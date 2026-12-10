import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  store,
  matchQuery,
  QueryBuilder,
  getNestedValue,
  applyFieldProjection,
} from '../store.js';

export function isMongoConnected() {
  return mongoose.connection.readyState === 1;
}

export function makeDocumentWrapper(data, getCollection, matchKeys) {
  const doc = {
    ...data,
    save: async function save() {
      store.init();
      const collection = getCollection();
      const idx = collection.findIndex((item) => matchKeys(item, doc));
      const next = { ...doc, updatedAt: new Date().toISOString() };
      delete next.save;
      delete next.toObject;
      if (idx >= 0) {
        collection[idx] = next;
      } else {
        collection.push(next);
      }
      store.persist();
      Object.assign(doc, next);
      return doc;
    },
    toObject: function toObject() {
      const copy = { ...doc };
      delete copy.save;
      delete copy.toObject;
      return copy;
    },
  };
  return doc;
}

export function createCollectionProxy({
  mongooseModel,
  getCollection,
  idPrefix,
  insertPosition = 'push',
  wrapDoc,
  matchIdentity = (item, doc) => item._id === doc._id || item.id === doc._id,
  onAggregate,
  defaultFields,
}) {
  const wrap = (raw) =>
    wrapDoc
      ? wrapDoc(raw)
      : makeDocumentWrapper(raw, getCollection, matchIdentity);

  function buildSingleResult(found, selectSpec = null) {
    return {
      select: (fields) => buildSingleResult(found, fields),
      lean: async () => {
        if (!found) return null;
        const copy = JSON.parse(JSON.stringify(found));
        return selectSpec ? applyFieldProjection(copy, selectSpec) : copy;
      },
      then: (resolve, reject) =>
        Promise.resolve(found ? wrap(found) : null).then(resolve, reject),
    };
  }

  return new Proxy(mongooseModel, {
    get(target, prop) {
      if (isMongoConnected() && prop !== 'db') {
        const val = Reflect.get(target, prop);
        return typeof val === 'function' ? val.bind(target) : val;
      }

      if (prop === 'db') {
        return { readyState: isMongoConnected() ? 1 : 0 };
      }

      if (prop === 'find') {
        return (filter = {}) =>
          new QueryBuilder(async () => {
            store.init();
            return getCollection().filter((item) => matchQuery(item, filter));
          });
      }

      if (prop === 'findById') {
        return (id) => {
          store.init();
          const found = getCollection().find((item) => item._id === id || item.id === id);
          return buildSingleResult(found);
        };
      }

      if (prop === 'findOne') {
        return (filter = {}) => {
          store.init();
          const found = getCollection().find((item) => matchQuery(item, filter));
          return buildSingleResult(found);
        };
      }

      if (prop === 'countDocuments') {
        return async (filter = {}) => {
          store.init();
          return getCollection().filter((item) => matchQuery(item, filter)).length;
        };
      }

      if (prop === 'distinct') {
        return async (field, filter = {}) => {
          store.init();
          const matched = getCollection().filter((item) => matchQuery(item, filter));
          const set = new Set(matched.map((item) => getNestedValue(item, field)).filter(Boolean));
          return Array.from(set);
        };
      }

      if (prop === 'create') {
        return async (data) => {
          store.init();
          const generatedId = data._id || `${idPrefix}-${crypto.randomUUID()}`;
          const nowIso = new Date().toISOString();
          const record = {
            ...(defaultFields ? defaultFields(data) : {}),
            ...data,
            _id: generatedId,
            id: data.id || generatedId,
            createdAt: data.createdAt
              ? new Date(data.createdAt).toISOString()
              : nowIso,
            updatedAt: nowIso,
          };
          const collection = getCollection();
          if (insertPosition === 'unshift') {
            collection.unshift(record);
          } else {
            collection.push(record);
          }
          store.persist();
          return wrap(record);
        };
      }

      if (prop === 'findByIdAndUpdate') {
        return async (id, update) => {
          store.init();
          const collection = getCollection();
          const idx = collection.findIndex((item) => item._id === id || item.id === id);
          if (idx === -1) return null;
          const patch = update?.$set ? update.$set : update;
          const updated = {
            ...collection[idx],
            ...patch,
            updatedAt: new Date().toISOString(),
          };
          collection[idx] = updated;
          store.persist();
          return wrap(updated);
        };
      }

      if (prop === 'updateOne') {
        return async (filter, update) => {
          store.init();
          const collection = getCollection();
          const idx = collection.findIndex((item) => matchQuery(item, filter));
          if (idx === -1) return { modifiedCount: 0 };
          const patch = update?.$set ? update.$set : update;
          collection[idx] = {
            ...collection[idx],
            ...patch,
            updatedAt: new Date().toISOString(),
          };
          store.persist();
          return { modifiedCount: 1 };
        };
      }

      if (prop === 'deleteOne') {
        return async (filter = {}) => {
          store.init();
          const collection = getCollection();
          const idx = collection.findIndex((item) => matchQuery(item, filter));
          if (idx === -1) return { deletedCount: 0 };
          collection.splice(idx, 1);
          store.persist();
          return { deletedCount: 1 };
        };
      }

      if (prop === 'aggregate' && onAggregate) {
        return async (pipeline) => {
          store.init();
          return onAggregate(getCollection(), pipeline);
        };
      }

      return Reflect.get(target, prop);
    },

    construct(target, args) {
      if (isMongoConnected()) {
        return Reflect.construct(target, args);
      }
      const data = args[0] || {};
      const generatedId = data._id || `${idPrefix}-${crypto.randomUUID()}`;
      return wrap({
        ...(defaultFields ? defaultFields(data) : {}),
        ...data,
        _id: generatedId,
        id: data.id || generatedId,
        createdAt: data.createdAt ? new Date(data.createdAt).toISOString() : new Date().toISOString(),
      });
    },
  });
}
