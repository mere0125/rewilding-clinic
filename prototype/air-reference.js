/**
 * A single-pass research reference, not a model of the occupied Clinic.
 * Torpy et al. (2018), https://doi.org/10.1007/s11869-017-0518-4
 * reported mean 56.6% single-pass MEK removal by the complete tested system.
 * No root-only, medical, room-wide or other-compound performance is inferred.
 */
export const AIR_REFERENCE = Object.freeze({
  compound: 'MEK',
  removalFraction: 0.566,
  normalizedInlet: 100,
  source: 'Torpy et al., 2018',
  doi: 'https://doi.org/10.1007/s11869-017-0518-4',
});

export function airReferenceFor(route = 'root') {
  const filterInUse = route !== 'bypass';
  return Object.freeze({
    route: filterInUse ? 'root' : 'bypass',
    filterInUse,
    inlet: AIR_REFERENCE.normalizedInlet,
    outlet: AIR_REFERENCE.normalizedInlet * (filterInUse ? 1 - AIR_REFERENCE.removalFraction : 1),
    freshAir: 'Maintained independently',
    status: 'Normalized research reference',
  });
}
