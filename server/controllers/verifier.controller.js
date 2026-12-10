import {
  completeVerifierVisit,
  listVerifierVisits,
  submitSecondVerifierAudit,
} from '../services/verifier.service.js';

export async function getVerifierVisits(req, res) {
  const result = await listVerifierVisits({ filter: req.query?.filter });
  res.json(result);
}

export async function postCompleteVerifierVisit(req, res) {
  const result = await completeVerifierVisit(req.params.id, req.body || {}, req.user);
  res.json(result);
}

export async function postAuditVerifierVisit(req, res) {
  const result = await submitSecondVerifierAudit(req.params.id, req.body || {}, req.user);
  res.json(result);
}
