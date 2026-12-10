import {
  confirmPropertyAvailability,
  createPropertyListing,
  deletePropertyListing,
  getMarketplaceSummary,
  getPropertyById,
  listProperties,
  updatePropertyListing,
} from '../services/property.service.js';

export async function getProperties(req, res) {
  const result = await listProperties(req.query);
  res.json(result);
}

export async function getSummary(_req, res) {
  const summary = await getMarketplaceSummary();
  res.json(summary);
}

export async function getProperty(req, res) {
  const property = await getPropertyById(req.params.id, req.user);
  res.json({ property });
}

export async function createProperty(req, res) {
  const result = await createPropertyListing(req.body, req.user);
  res.status(201).json(result);
}

export async function updateProperty(req, res) {
  const property = await updatePropertyListing(req.params.id, req.body, req.user);
  res.json({ property });
}

export async function confirmAvailability(req, res) {
  const property = await confirmPropertyAvailability(req.params.id, req.user);
  res.json({ property });
}

export async function removeProperty(req, res) {
  const result = await deletePropertyListing(req.params.id, req.user);
  res.json(result);
}
