/** Stands in for `virtual:map-layer-sizes` in tests: every layer is 2048 px square, untiled. */
export default new Proxy({}, { get: () => ({ width: 2048, height: 2048 }) })
