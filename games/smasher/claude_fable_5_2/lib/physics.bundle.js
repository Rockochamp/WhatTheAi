/* Rapier 2D 0.21.0 (https://rapier.rs), © Dimforge, Apache-2.0: see RAPIER-LICENSE.txt. Its WebAssembly is beside this file: rapier2d-simd-0.21.0.wasm for browsers with SIMD, rapier2d-0.21.0.wasm for the others. */

// <stdin>
var A = class _A2 {
  static __wrap(I2) {
    const g2 = Object.create(_A2.prototype);
    return g2.__wbg_ptr = I2, f.register(g2, g2.__wbg_ptr, g2), g2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, f.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawbroadphase_free(A2, 0);
  }
  castRayAndGetNormal(A2, I2, g2, Q2, B2, E2, i2, D2, o2, w2, S2, h2) {
    try {
      YA(A2, M), YA(I2, L), YA(g2, C), YA(Q2, O), YA(B2, O);
      const y2 = AI.rawbroadphase_castRayAndGetNormal(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2, i2, D2, jA(o2) ? Number.MAX_SAFE_INTEGER : o2 >>> 0, !jA(w2), jA(w2) ? 0 : w2, !jA(S2), jA(S2) ? 0 : S2, LA(h2));
      return 0 === y2 ? void 0 : c.__wrap(y2);
    } finally {
      XA[uA++] = void 0;
    }
  }
  castRay(A2, I2, g2, Q2, B2, E2, i2, D2, o2, w2, S2, h2) {
    try {
      YA(A2, M), YA(I2, L), YA(g2, C), YA(Q2, O), YA(B2, O);
      const y2 = AI.rawbroadphase_castRay(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2, i2, D2, jA(o2) ? Number.MAX_SAFE_INTEGER : o2 >>> 0, !jA(w2), jA(w2) ? 0 : w2, !jA(S2), jA(S2) ? 0 : S2, LA(h2));
      return 0 === y2 ? void 0 : a.__wrap(y2);
    } finally {
      XA[uA++] = void 0;
    }
  }
  castShape(A2, I2, g2, B2, E2, i2, D2, o2, w2, S2, h2, y2, G2, N2, F2) {
    try {
      YA(A2, M), YA(I2, L), YA(g2, C), YA(B2, O), YA(E2, q), YA(i2, O), YA(D2, t);
      const K2 = AI.rawbroadphase_castShape(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2.__wbg_ptr, D2.__wbg_ptr, o2, w2, S2, h2, jA(y2) ? Number.MAX_SAFE_INTEGER : y2 >>> 0, !jA(G2), jA(G2) ? 0 : G2, !jA(N2), jA(N2) ? 0 : N2, LA(F2));
      return 0 === K2 ? void 0 : Q.__wrap(K2);
    } finally {
      XA[uA++] = void 0;
    }
  }
  collidersWithAabbIntersectingAabb(A2, I2, g2, Q2, B2, E2) {
    try {
      YA(A2, M), YA(I2, L), YA(g2, C), YA(Q2, O), YA(B2, O), AI.rawbroadphase_collidersWithAabbIntersectingAabb(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, LA(E2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  intersectionWithShape(A2, I2, g2, Q2, B2, E2, i2, D2, o2, w2, S2) {
    try {
      const G2 = AI.__wbindgen_add_to_stack_pointer(-16);
      YA(A2, M), YA(I2, L), YA(g2, C), YA(Q2, O), YA(B2, q), YA(E2, t), AI.rawbroadphase_intersectionWithShape(G2, this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2, jA(D2) ? Number.MAX_SAFE_INTEGER : D2 >>> 0, !jA(o2), jA(o2) ? 0 : o2, !jA(w2), jA(w2) ? 0 : w2, LA(S2));
      var h2 = dA().getInt32(G2 + 0, true), y2 = dA().getFloat64(G2 + 8, true);
      return 0 === h2 ? void 0 : y2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16), XA[uA++] = void 0;
    }
  }
  intersectionsWithPoint(A2, I2, g2, Q2, B2, E2, i2, D2, o2, w2) {
    try {
      YA(A2, M), YA(I2, L), YA(g2, C), YA(Q2, O), AI.rawbroadphase_intersectionsWithPoint(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, LA(B2), E2, jA(i2) ? Number.MAX_SAFE_INTEGER : i2 >>> 0, !jA(D2), jA(D2) ? 0 : D2, !jA(o2), jA(o2) ? 0 : o2, LA(w2));
    } finally {
      XA[uA++] = void 0, XA[uA++] = void 0;
    }
  }
  intersectionsWithRay(A2, I2, g2, Q2, B2, E2, i2, D2, o2, w2, S2, h2, y2) {
    try {
      YA(A2, M), YA(I2, L), YA(g2, C), YA(Q2, O), YA(B2, O), AI.rawbroadphase_intersectionsWithRay(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2, i2, LA(D2), o2, jA(w2) ? Number.MAX_SAFE_INTEGER : w2 >>> 0, !jA(S2), jA(S2) ? 0 : S2, !jA(h2), jA(h2) ? 0 : h2, LA(y2));
    } finally {
      XA[uA++] = void 0, XA[uA++] = void 0;
    }
  }
  intersectionsWithShape(A2, I2, g2, Q2, B2, E2, i2, D2, o2, w2, S2, h2) {
    try {
      YA(A2, M), YA(I2, L), YA(g2, C), YA(Q2, O), YA(B2, q), YA(E2, t), AI.rawbroadphase_intersectionsWithShape(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, LA(i2), D2, jA(o2) ? Number.MAX_SAFE_INTEGER : o2 >>> 0, !jA(w2), jA(w2) ? 0 : w2, !jA(S2), jA(S2) ? 0 : S2, LA(h2));
    } finally {
      XA[uA++] = void 0, XA[uA++] = void 0;
    }
  }
  constructor() {
    const A2 = AI.rawbroadphase_new();
    return this.__wbg_ptr = A2, f.register(this, this.__wbg_ptr, this), this;
  }
  projectPointAndGetFeature(A2, I2, g2, Q2, B2, E2, i2, D2, o2) {
    try {
      YA(A2, M), YA(I2, L), YA(g2, C), YA(Q2, O);
      const w2 = AI.rawbroadphase_projectPointAndGetFeature(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2, jA(E2) ? Number.MAX_SAFE_INTEGER : E2 >>> 0, !jA(i2), jA(i2) ? 0 : i2, !jA(D2), jA(D2) ? 0 : D2, LA(o2));
      return 0 === w2 ? void 0 : R.__wrap(w2);
    } finally {
      XA[uA++] = void 0;
    }
  }
  projectPoint(A2, I2, g2, Q2, B2, E2, i2, D2, o2, w2) {
    try {
      YA(A2, M), YA(I2, L), YA(g2, C), YA(Q2, O);
      const S2 = AI.rawbroadphase_projectPoint(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2, E2, jA(i2) ? Number.MAX_SAFE_INTEGER : i2 >>> 0, !jA(D2), jA(D2) ? 0 : D2, !jA(o2), jA(o2) ? 0 : o2, LA(w2));
      return 0 === S2 ? void 0 : R.__wrap(S2);
    } finally {
      XA[uA++] = void 0;
    }
  }
};
Symbol.dispose && (A.prototype[Symbol.dispose] = A.prototype.free);
var I = class {
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, Z.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawccdsolver_free(A2, 0);
  }
  constructor() {
    const A2 = AI.rawccdsolver_new();
    return this.__wbg_ptr = A2, Z.register(this, this.__wbg_ptr, this), this;
  }
};
Symbol.dispose && (I.prototype[Symbol.dispose] = I.prototype.free);
var g = class {
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, P.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawcharactercollision_free(A2, 0);
  }
  handle() {
    return AI.rawcharactercollision_handle(this.__wbg_ptr);
  }
  constructor() {
    const A2 = AI.rawcharactercollision_new();
    return this.__wbg_ptr = A2, P.register(this, this.__wbg_ptr, this), this;
  }
  toi() {
    return AI.rawcharactercollision_toi(this.__wbg_ptr);
  }
  translationDeltaApplied(A2) {
    try {
      AI.rawcharactercollision_translationDeltaApplied(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  translationDeltaRemaining(A2) {
    try {
      AI.rawcharactercollision_translationDeltaRemaining(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  worldNormal1(A2) {
    try {
      AI.rawcharactercollision_worldNormal1(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  worldNormal2(A2) {
    try {
      AI.rawcharactercollision_worldNormal2(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  worldWitness1(A2) {
    try {
      AI.rawcharactercollision_worldWitness1(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  worldWitness2(A2) {
    try {
      AI.rawcharactercollision_worldWitness2(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
};
Symbol.dispose && (g.prototype[Symbol.dispose] = g.prototype.free);
var C = class _C {
  static __wrap(A2) {
    const I2 = Object.create(_C.prototype);
    return I2.__wbg_ptr = A2, W.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, W.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawcolliderset_free(A2, 0);
  }
  coActiveCollisionTypes(A2) {
    return AI.rawcolliderset_coActiveCollisionTypes(this.__wbg_ptr, A2);
  }
  coActiveEvents(A2) {
    return AI.rawcolliderset_coActiveEvents(this.__wbg_ptr, A2) >>> 0;
  }
  coActiveHooks(A2) {
    return AI.rawcolliderset_coActiveHooks(this.__wbg_ptr, A2) >>> 0;
  }
  coCastCollider(A2, I2, g2, C2, B2, E2, i2) {
    YA(I2, O), YA(C2, O);
    const D2 = AI.rawcolliderset_coCastCollider(this.__wbg_ptr, A2, I2.__wbg_ptr, g2, C2.__wbg_ptr, B2, E2, i2);
    return 0 === D2 ? void 0 : Q.__wrap(D2);
  }
  coCastRayAndGetNormal(A2, I2, g2, C2, Q2) {
    YA(I2, O), YA(g2, O);
    const B2 = AI.rawcolliderset_coCastRayAndGetNormal(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2, Q2);
    return 0 === B2 ? void 0 : Y.__wrap(B2);
  }
  coCastRay(A2, I2, g2, C2, Q2) {
    YA(I2, O), YA(g2, O);
    return AI.rawcolliderset_coCastRay(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2, Q2);
  }
  coCastShape(A2, I2, g2, C2, Q2, B2, E2, i2, D2) {
    YA(I2, O), YA(g2, t), YA(C2, O), YA(Q2, q), YA(B2, O);
    const o2 = AI.rawcolliderset_coCastShape(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2, i2, D2);
    return 0 === o2 ? void 0 : l.__wrap(o2);
  }
  coCollisionGroups(A2) {
    return AI.rawcolliderset_coCollisionGroups(this.__wbg_ptr, A2) >>> 0;
  }
  coCombineVoxelStates(A2, I2, g2, C2) {
    AI.rawcolliderset_coCombineVoxelStates(this.__wbg_ptr, A2, I2, g2, C2);
  }
  coCompoundFlags(A2) {
    const I2 = AI.rawcolliderset_coCompoundFlags(this.__wbg_ptr, A2);
    return I2 === Number.MAX_SAFE_INTEGER ? void 0 : I2;
  }
  coContactCollider(A2, I2, g2) {
    const C2 = AI.rawcolliderset_coContactCollider(this.__wbg_ptr, A2, I2, g2);
    return 0 === C2 ? void 0 : r.__wrap(C2);
  }
  coContactForceEventThreshold(A2) {
    return AI.rawcolliderset_coContactForceEventThreshold(this.__wbg_ptr, A2);
  }
  coContactShape(A2, I2, g2, C2, Q2) {
    YA(I2, t), YA(g2, O), YA(C2, q);
    const B2 = AI.rawcolliderset_coContactShape(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2);
    return 0 === B2 ? void 0 : r.__wrap(B2);
  }
  coContactSkin(A2) {
    return AI.rawcolliderset_coContactSkin(this.__wbg_ptr, A2);
  }
  coContainsPoint(A2, I2) {
    YA(I2, O);
    return 0 !== AI.rawcolliderset_coContainsPoint(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  coDensity(A2) {
    return AI.rawcolliderset_coDensity(this.__wbg_ptr, A2);
  }
  coFrictionCombineRule(A2) {
    return AI.rawcolliderset_coFrictionCombineRule(this.__wbg_ptr, A2) >>> 0;
  }
  coFriction(A2) {
    return AI.rawcolliderset_coFriction(this.__wbg_ptr, A2);
  }
  coHalfExtents(A2, I2) {
    try {
      return 0 !== AI.rawcolliderset_coHalfExtents(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  coHalfHeight(A2) {
    const I2 = AI.rawcolliderset_coHalfHeight(this.__wbg_ptr, A2);
    return I2 === Number.MAX_SAFE_INTEGER ? void 0 : I2;
  }
  coHalfspaceNormal(A2, I2) {
    try {
      return 0 !== AI.rawcolliderset_coHalfspaceNormal(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  coHeightfieldHeights(A2) {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawcolliderset_coHeightfieldHeights(C2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(C2 + 0, true), g2 = dA().getInt32(C2 + 4, true);
      let Q2;
      return 0 !== I2 && (Q2 = qA(I2, g2).slice(), AI.__wbindgen_export2(I2, 4 * g2, 4)), Q2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  coHeightfieldScale(A2, I2) {
    try {
      return 0 !== AI.rawcolliderset_coHeightfieldScale(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  coIndices(A2) {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawcolliderset_coIndices(C2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(C2 + 0, true), g2 = dA().getInt32(C2 + 4, true);
      let Q2;
      return 0 !== I2 && (Q2 = tA(I2, g2).slice(), AI.__wbindgen_export2(I2, 4 * g2, 4)), Q2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  coIntersectsRay(A2, I2, g2, C2) {
    YA(I2, O), YA(g2, O);
    return 0 !== AI.rawcolliderset_coIntersectsRay(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2);
  }
  coIntersectsShape(A2, I2, g2, C2) {
    YA(I2, t), YA(g2, O), YA(C2, q);
    return 0 !== AI.rawcolliderset_coIntersectsShape(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr);
  }
  coIsDeformable(A2) {
    return 0 !== AI.rawcolliderset_coIsDeformable(this.__wbg_ptr, A2);
  }
  coIsEnabled(A2) {
    return 0 !== AI.rawcolliderset_coIsEnabled(this.__wbg_ptr, A2);
  }
  coIsSensor(A2) {
    return 0 !== AI.rawcolliderset_coIsSensor(this.__wbg_ptr, A2);
  }
  coMass(A2) {
    return AI.rawcolliderset_coMass(this.__wbg_ptr, A2);
  }
  coParent(A2) {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawcolliderset_coParent(C2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(C2 + 0, true), g2 = dA().getFloat64(C2 + 8, true);
      return 0 === I2 ? void 0 : g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  coPolylineFlags(A2) {
    const I2 = AI.rawcolliderset_coPolylineFlags(this.__wbg_ptr, A2);
    return I2 === Number.MAX_SAFE_INTEGER ? void 0 : I2;
  }
  coProjectPoint(A2, I2, g2) {
    YA(I2, O);
    const C2 = AI.rawcolliderset_coProjectPoint(this.__wbg_ptr, A2, I2.__wbg_ptr, g2);
    return J.__wrap(C2);
  }
  coPropagateVoxelChange(A2, I2, g2, C2, Q2, B2) {
    AI.rawcolliderset_coPropagateVoxelChange(this.__wbg_ptr, A2, I2, g2, C2, Q2, B2);
  }
  coRadius(A2) {
    const I2 = AI.rawcolliderset_coRadius(this.__wbg_ptr, A2);
    return I2 === Number.MAX_SAFE_INTEGER ? void 0 : I2;
  }
  coRestitutionCombineRule(A2) {
    return AI.rawcolliderset_coRestitutionCombineRule(this.__wbg_ptr, A2) >>> 0;
  }
  coRestitution(A2) {
    return AI.rawcolliderset_coRestitution(this.__wbg_ptr, A2);
  }
  coRotationWrtParent(A2) {
    return AI.rawcolliderset_coRotationWrtParent(this.__wbg_ptr, A2);
  }
  coRotation(A2) {
    return AI.rawcolliderset_coRotation(this.__wbg_ptr, A2);
  }
  coRoundRadius(A2) {
    const I2 = AI.rawcolliderset_coRoundRadius(this.__wbg_ptr, A2);
    return I2 === Number.MAX_SAFE_INTEGER ? void 0 : I2;
  }
  coSetActiveCollisionTypes(A2, I2) {
    AI.rawcolliderset_coSetActiveCollisionTypes(this.__wbg_ptr, A2, I2);
  }
  coSetActiveEvents(A2, I2) {
    AI.rawcolliderset_coSetActiveEvents(this.__wbg_ptr, A2, I2);
  }
  coSetActiveHooks(A2, I2) {
    AI.rawcolliderset_coSetActiveHooks(this.__wbg_ptr, A2, I2);
  }
  coSetCollisionGroups(A2, I2) {
    AI.rawcolliderset_coSetCollisionGroups(this.__wbg_ptr, A2, I2);
  }
  coSetContactForceEventThreshold(A2, I2) {
    AI.rawcolliderset_coSetContactForceEventThreshold(this.__wbg_ptr, A2, I2);
  }
  coSetContactSkin(A2, I2) {
    AI.rawcolliderset_coSetContactSkin(this.__wbg_ptr, A2, I2);
  }
  coSetDensity(A2, I2) {
    AI.rawcolliderset_coSetDensity(this.__wbg_ptr, A2, I2);
  }
  coSetEnabled(A2, I2) {
    AI.rawcolliderset_coSetEnabled(this.__wbg_ptr, A2, I2);
  }
  coSetFrictionCombineRule(A2, I2) {
    AI.rawcolliderset_coSetFrictionCombineRule(this.__wbg_ptr, A2, I2);
  }
  coSetFriction(A2, I2) {
    AI.rawcolliderset_coSetFriction(this.__wbg_ptr, A2, I2);
  }
  coSetHalfExtents(A2, I2) {
    YA(I2, O), AI.rawcolliderset_coSetHalfExtents(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  coSetHalfHeight(A2, I2) {
    AI.rawcolliderset_coSetHalfHeight(this.__wbg_ptr, A2, I2);
  }
  coSetMassProperties(A2, I2, g2, C2) {
    YA(g2, O), AI.rawcolliderset_coSetMassProperties(this.__wbg_ptr, A2, I2, g2.__wbg_ptr, C2);
  }
  coSetMass(A2, I2) {
    AI.rawcolliderset_coSetMass(this.__wbg_ptr, A2, I2);
  }
  coSetRadius(A2, I2) {
    AI.rawcolliderset_coSetRadius(this.__wbg_ptr, A2, I2);
  }
  coSetRestitutionCombineRule(A2, I2) {
    AI.rawcolliderset_coSetRestitutionCombineRule(this.__wbg_ptr, A2, I2);
  }
  coSetRestitution(A2, I2) {
    AI.rawcolliderset_coSetRestitution(this.__wbg_ptr, A2, I2);
  }
  coSetRotationWrtParent(A2, I2) {
    AI.rawcolliderset_coSetRotationWrtParent(this.__wbg_ptr, A2, I2);
  }
  coSetRotation(A2, I2) {
    AI.rawcolliderset_coSetRotation(this.__wbg_ptr, A2, I2);
  }
  coSetRoundRadius(A2, I2) {
    AI.rawcolliderset_coSetRoundRadius(this.__wbg_ptr, A2, I2);
  }
  coSetSensor(A2, I2) {
    AI.rawcolliderset_coSetSensor(this.__wbg_ptr, A2, I2);
  }
  coSetShape(A2, I2) {
    YA(I2, t), AI.rawcolliderset_coSetShape(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  coSetSolverGroups(A2, I2) {
    AI.rawcolliderset_coSetSolverGroups(this.__wbg_ptr, A2, I2);
  }
  coSetTranslationWrtParent(A2, I2, g2) {
    AI.rawcolliderset_coSetTranslationWrtParent(this.__wbg_ptr, A2, I2, g2);
  }
  coSetTranslation(A2, I2, g2) {
    AI.rawcolliderset_coSetTranslation(this.__wbg_ptr, A2, I2, g2);
  }
  coSetVoxel(A2, I2, g2, C2) {
    AI.rawcolliderset_coSetVoxel(this.__wbg_ptr, A2, I2, g2, C2);
  }
  coShapeType(A2) {
    return AI.rawcolliderset_coShapeType(this.__wbg_ptr, A2);
  }
  coShape(A2) {
    const I2 = AI.rawcolliderset_coShape(this.__wbg_ptr, A2);
    return t.__wrap(I2);
  }
  coSoftBody(A2) {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawcolliderset_coSoftBody(C2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(C2 + 0, true), g2 = dA().getFloat64(C2 + 8, true);
      return 0 === I2 ? void 0 : g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  coSolverGroups(A2) {
    return AI.rawcolliderset_coSolverGroups(this.__wbg_ptr, A2) >>> 0;
  }
  coTranslationWrtParent(A2, I2) {
    try {
      return 0 !== AI.rawcolliderset_coTranslationWrtParent(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  coTranslation(A2, I2) {
    try {
      AI.rawcolliderset_coTranslation(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  coTriMeshFlags(A2) {
    const I2 = AI.rawcolliderset_coTriMeshFlags(this.__wbg_ptr, A2);
    return I2 === Number.MAX_SAFE_INTEGER ? void 0 : I2;
  }
  coVertices(A2) {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawcolliderset_coVertices(C2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(C2 + 0, true), g2 = dA().getInt32(C2 + 4, true);
      let Q2;
      return 0 !== I2 && (Q2 = qA(I2, g2).slice(), AI.__wbindgen_export2(I2, 4 * g2, 4)), Q2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  coVolume(A2) {
    return AI.rawcolliderset_coVolume(this.__wbg_ptr, A2);
  }
  coVoxelData(A2) {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawcolliderset_coVoxelData(C2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(C2 + 0, true), g2 = dA().getInt32(C2 + 4, true);
      let Q2;
      return 0 !== I2 && (Q2 = HA(I2, g2).slice(), AI.__wbindgen_export2(I2, 4 * g2, 4)), Q2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  coVoxelSize(A2) {
    const I2 = AI.rawcolliderset_coVoxelSize(this.__wbg_ptr, A2);
    return 0 === I2 ? void 0 : O.__wrap(I2);
  }
  contains(A2) {
    return 0 !== AI.rawcolliderset_contains(this.__wbg_ptr, A2);
  }
  createCollider(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2, h2, y2, G2, N2, F2, K2, s2, M2, U2, k2, R2, J2) {
    try {
      const Y2 = AI.__wbindgen_add_to_stack_pointer(-16);
      YA(I2, t), YA(g2, O), YA(C2, q), YA(E2, O), YA(J2, L), AI.rawcolliderset_createCollider(Y2, this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2, B2, E2.__wbg_ptr, i2, D2, o2, w2, S2, h2, y2, G2, N2, F2, K2, s2, M2, U2, k2, R2, J2.__wbg_ptr);
      var a2 = dA().getInt32(Y2 + 0, true), c2 = dA().getFloat64(Y2 + 8, true);
      return 0 === a2 ? void 0 : c2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  createDeformableCollider(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2, h2, y2, G2, N2, F2, K2, s2, M2, U2, k2, R2, J2, a2, c2, Y2, H2) {
    try {
      const d2 = AI.__wbindgen_add_to_stack_pointer(-16);
      YA(I2, t), YA(g2, O), YA(C2, q), YA(E2, O);
      const e2 = mA(R2, AI.__wbindgen_export3), p2 = II;
      YA(Y2, L), YA(H2, n), AI.rawcolliderset_createDeformableCollider(d2, this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2, B2, E2.__wbg_ptr, i2, D2, o2, w2, S2, h2, y2, G2, N2, F2, K2, s2, M2, U2, k2, e2, p2, J2, a2, c2, Y2.__wbg_ptr, H2.__wbg_ptr);
      var l2 = dA().getInt32(d2 + 0, true), r2 = dA().getFloat64(d2 + 8, true);
      return 0 === l2 ? void 0 : r2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  forEachColliderHandle(A2) {
    try {
      AI.rawcolliderset_forEachColliderHandle(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  isHandleValid(A2) {
    return 0 !== AI.rawcolliderset_isHandleValid(this.__wbg_ptr, A2);
  }
  len() {
    return AI.rawcolliderset_len(this.__wbg_ptr) >>> 0;
  }
  constructor() {
    const A2 = AI.rawcolliderset_new();
    return this.__wbg_ptr = A2, W.register(this, this.__wbg_ptr, this), this;
  }
  remove(A2, I2, g2, C2, Q2) {
    YA(I2, G), YA(g2, L), YA(C2, n), AI.rawcolliderset_remove(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2);
  }
};
Symbol.dispose && (C.prototype[Symbol.dispose] = C.prototype.free);
var Q = class _Q {
  static __wrap(A2) {
    const I2 = Object.create(_Q.prototype);
    return I2.__wbg_ptr = A2, X.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, X.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawcollidershapecasthit_free(A2, 0);
  }
  colliderHandle() {
    return AI.rawcollidershapecasthit_colliderHandle(this.__wbg_ptr);
  }
  getComponents(A2) {
    try {
      AI.rawcollidershapecasthit_getComponents(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
};
Symbol.dispose && (Q.prototype[Symbol.dispose] = Q.prototype.free);
var B = class _B {
  static __wrap(A2) {
    const I2 = Object.create(_B.prototype);
    return I2.__wbg_ptr = A2, V.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, V.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawcontactforceevent_free(A2, 0);
  }
  collider1() {
    return AI.rawcontactforceevent_collider1(this.__wbg_ptr);
  }
  collider2() {
    return AI.rawcontactforceevent_collider2(this.__wbg_ptr);
  }
  max_force_direction(A2) {
    try {
      AI.rawcontactforceevent_max_force_direction(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  max_force_magnitude() {
    return AI.rawcontactforceevent_max_force_magnitude(this.__wbg_ptr);
  }
  total_force(A2) {
    try {
      AI.rawcontactforceevent_total_force(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  total_force_magnitude() {
    return AI.rawcontactforceevent_total_force_magnitude(this.__wbg_ptr);
  }
};
Symbol.dispose && (B.prototype[Symbol.dispose] = B.prototype.free);
var E = class _E {
  static __wrap(A2) {
    const I2 = Object.create(_E.prototype);
    return I2.__wbg_ptr = A2, j.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, j.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawcontactmanifold_free(A2, 0);
  }
  contact_dist(A2) {
    return AI.rawcontactmanifold_contact_dist(this.__wbg_ptr, A2);
  }
  contact_fid1(A2) {
    return AI.rawcontactmanifold_contact_fid1(this.__wbg_ptr, A2) >>> 0;
  }
  contact_fid2(A2) {
    return AI.rawcontactmanifold_contact_fid2(this.__wbg_ptr, A2) >>> 0;
  }
  contact_impulse(A2) {
    return AI.rawcontactmanifold_contact_impulse(this.__wbg_ptr, A2);
  }
  contact_local_p1(A2, I2) {
    try {
      return 0 !== AI.rawcontactmanifold_contact_local_p1(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  contact_local_p2(A2, I2) {
    try {
      return 0 !== AI.rawcontactmanifold_contact_local_p2(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  contact_tangent_impulse(A2) {
    return AI.rawcontactmanifold_contact_tangent_impulse(this.__wbg_ptr, A2);
  }
  friction() {
    return AI.rawcontactmanifold_friction(this.__wbg_ptr);
  }
  local_n1(A2) {
    try {
      AI.rawcontactmanifold_local_n1(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  local_n2(A2) {
    try {
      AI.rawcontactmanifold_local_n2(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  normal(A2) {
    try {
      AI.rawcontactmanifold_normal(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  num_contacts() {
    return AI.rawcontactmanifold_num_contacts(this.__wbg_ptr) >>> 0;
  }
  num_solver_contacts() {
    return AI.rawcontactmanifold_num_solver_contacts(this.__wbg_ptr) >>> 0;
  }
  restitution() {
    return AI.rawcontactmanifold_restitution(this.__wbg_ptr);
  }
  solver_contact_dist(A2) {
    return AI.rawcontactmanifold_solver_contact_dist(this.__wbg_ptr, A2);
  }
  solver_contact_point(A2, I2, g2) {
    try {
      YA(A2, L);
      return 0 !== AI.rawcontactmanifold_solver_contact_point(this.__wbg_ptr, A2.__wbg_ptr, I2, LA(g2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  solver_contact_tangent_velocity(A2, I2) {
    try {
      AI.rawcontactmanifold_solver_contact_tangent_velocity(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  subshape1() {
    return AI.rawcontactmanifold_subshape1(this.__wbg_ptr) >>> 0;
  }
  subshape2() {
    return AI.rawcontactmanifold_subshape2(this.__wbg_ptr) >>> 0;
  }
};
Symbol.dispose && (E.prototype[Symbol.dispose] = E.prototype.free);
var i = class _i {
  static __wrap(A2) {
    const I2 = Object.create(_i.prototype);
    return I2.__wbg_ptr = A2, m.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, m.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawcontactpair_free(A2, 0);
  }
  collider1() {
    return AI.rawcontactpair_collider1(this.__wbg_ptr);
  }
  collider2() {
    return AI.rawcontactpair_collider2(this.__wbg_ptr);
  }
  contactManifold(A2) {
    const I2 = AI.rawcontactpair_contactManifold(this.__wbg_ptr, A2);
    return 0 === I2 ? void 0 : E.__wrap(I2);
  }
  numContactManifolds() {
    return AI.rawcontactpair_numContactManifolds(this.__wbg_ptr) >>> 0;
  }
};
Symbol.dispose && (i.prototype[Symbol.dispose] = i.prototype.free);
var D = class {
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, z.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawdebugrenderpipeline_free(A2, 0);
  }
  colors() {
    return vA(AI.rawdebugrenderpipeline_colors(this.__wbg_ptr));
  }
  constructor() {
    const A2 = AI.rawdebugrenderpipeline_new();
    return this.__wbg_ptr = A2, z.register(this, this.__wbg_ptr, this), this;
  }
  render(A2, I2, g2, Q2, B2, E2, i2, D2) {
    try {
      YA(A2, L), YA(I2, C), YA(g2, n), YA(Q2, h), YA(B2, s), YA(E2, M), AI.rawdebugrenderpipeline_render(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2, LA(D2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  vertices() {
    return vA(AI.rawdebugrenderpipeline_vertices(this.__wbg_ptr));
  }
};
Symbol.dispose && (D.prototype[Symbol.dispose] = D.prototype.free);
var o = class _o {
  static __wrap(A2) {
    const I2 = Object.create(_o.prototype);
    return I2.__wbg_ptr = A2, u.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, u.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawdeserializedworld_free(A2, 0);
  }
  takeBodies() {
    const A2 = AI.rawdeserializedworld_takeBodies(this.__wbg_ptr);
    return 0 === A2 ? void 0 : L.__wrap(A2);
  }
  takeBroadPhase() {
    const I2 = AI.rawdeserializedworld_takeBroadPhase(this.__wbg_ptr);
    return 0 === I2 ? void 0 : A.__wrap(I2);
  }
  takeColliders() {
    const A2 = AI.rawdeserializedworld_takeColliders(this.__wbg_ptr);
    return 0 === A2 ? void 0 : C.__wrap(A2);
  }
  takeGravity() {
    const A2 = AI.rawdeserializedworld_takeGravity(this.__wbg_ptr);
    return 0 === A2 ? void 0 : O.__wrap(A2);
  }
  takeImpulseJoints() {
    const A2 = AI.rawdeserializedworld_takeImpulseJoints(this.__wbg_ptr);
    return 0 === A2 ? void 0 : h.__wrap(A2);
  }
  takeIntegrationParameters() {
    const A2 = AI.rawdeserializedworld_takeIntegrationParameters(this.__wbg_ptr);
    return 0 === A2 ? void 0 : y.__wrap(A2);
  }
  takeIslandManager() {
    const A2 = AI.rawdeserializedworld_takeIslandManager(this.__wbg_ptr);
    return 0 === A2 ? void 0 : G.__wrap(A2);
  }
  takeMultibodyJoints() {
    const A2 = AI.rawdeserializedworld_takeMultibodyJoints(this.__wbg_ptr);
    return 0 === A2 ? void 0 : s.__wrap(A2);
  }
  takeNarrowPhase() {
    const A2 = AI.rawdeserializedworld_takeNarrowPhase(this.__wbg_ptr);
    return 0 === A2 ? void 0 : M.__wrap(A2);
  }
  takeSoftBodies() {
    const A2 = AI.rawdeserializedworld_takeSoftBodies(this.__wbg_ptr);
    return 0 === A2 ? void 0 : n.__wrap(A2);
  }
};
Symbol.dispose && (o.prototype[Symbol.dispose] = o.prototype.free);
var w = class {
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, v.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_raweventqueue_free(A2, 0);
  }
  clear() {
    AI.raweventqueue_clear(this.__wbg_ptr);
  }
  drainCollisionEvents(A2) {
    try {
      AI.raweventqueue_drainCollisionEvents(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  drainContactForceEvents(A2) {
    try {
      AI.raweventqueue_drainContactForceEvents(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  drainSoftBodyTearEvents(A2) {
    try {
      AI.raweventqueue_drainSoftBodyTearEvents(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  constructor(A2) {
    const I2 = AI.raweventqueue_new(A2);
    return this.__wbg_ptr = I2, v.register(this, this.__wbg_ptr, this), this;
  }
};
Symbol.dispose && (w.prototype[Symbol.dispose] = w.prototype.free), Object.freeze({ Vertex: 0, 0: "Vertex", Face: 1, 1: "Face", Unknown: 2, 2: "Unknown" });
var S = class _S {
  static __wrap(A2) {
    const I2 = Object.create(_S.prototype);
    return I2.__wbg_ptr = A2, _.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, _.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawgenericjoint_free(A2, 0);
  }
  static fixed(A2, I2, g2, C2) {
    YA(A2, O), YA(I2, q), YA(g2, O), YA(C2, q);
    const Q2 = AI.rawgenericjoint_fixed(A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr);
    return _S.__wrap(Q2);
  }
  static prismatic(A2, I2, g2, C2, Q2, B2) {
    YA(A2, O), YA(I2, O), YA(g2, O);
    const E2 = AI.rawgenericjoint_prismatic(A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2, Q2, B2);
    return 0 === E2 ? void 0 : _S.__wrap(E2);
  }
  static revolute(A2, I2) {
    YA(A2, O), YA(I2, O);
    const g2 = AI.rawgenericjoint_revolute(A2.__wbg_ptr, I2.__wbg_ptr);
    return 0 === g2 ? void 0 : _S.__wrap(g2);
  }
  static rope(A2, I2, g2) {
    YA(I2, O), YA(g2, O);
    const C2 = AI.rawgenericjoint_rope(A2, I2.__wbg_ptr, g2.__wbg_ptr);
    return _S.__wrap(C2);
  }
  static spring(A2, I2, g2, C2, Q2) {
    YA(C2, O), YA(Q2, O);
    const B2 = AI.rawgenericjoint_spring(A2, I2, g2, C2.__wbg_ptr, Q2.__wbg_ptr);
    return _S.__wrap(B2);
  }
};
Symbol.dispose && (S.prototype[Symbol.dispose] = S.prototype.free);
var h = class _h {
  static __wrap(A2) {
    const I2 = Object.create(_h.prototype);
    return I2.__wbg_ptr = A2, $.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, $.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawimpulsejointset_free(A2, 0);
  }
  contains(A2) {
    return 0 !== AI.rawimpulsejointset_contains(this.__wbg_ptr, A2);
  }
  createJoint(A2, I2, g2, C2) {
    YA(A2, S);
    return AI.rawimpulsejointset_createJoint(this.__wbg_ptr, A2.__wbg_ptr, I2, g2, C2);
  }
  forEachJointAttachedToRigidBody(A2, I2) {
    try {
      AI.rawimpulsejointset_forEachJointAttachedToRigidBody(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  forEachJointHandle(A2) {
    try {
      AI.rawimpulsejointset_forEachJointHandle(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  jointAnchor1(A2, I2) {
    try {
      AI.rawimpulsejointset_jointAnchor1(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  jointAnchor2(A2, I2) {
    try {
      AI.rawimpulsejointset_jointAnchor2(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  jointBodyHandle1(A2) {
    return AI.rawimpulsejointset_jointBodyHandle1(this.__wbg_ptr, A2);
  }
  jointBodyHandle2(A2) {
    return AI.rawimpulsejointset_jointBodyHandle2(this.__wbg_ptr, A2);
  }
  jointConfigureMotorModel(A2, I2, g2) {
    AI.rawimpulsejointset_jointConfigureMotorModel(this.__wbg_ptr, A2, I2, g2);
  }
  jointConfigureMotorPosition(A2, I2, g2, C2, Q2) {
    AI.rawimpulsejointset_jointConfigureMotorPosition(this.__wbg_ptr, A2, I2, g2, C2, Q2);
  }
  jointConfigureMotorVelocity(A2, I2, g2, C2) {
    AI.rawimpulsejointset_jointConfigureMotorVelocity(this.__wbg_ptr, A2, I2, g2, C2);
  }
  jointConfigureMotor(A2, I2, g2, C2, Q2, B2) {
    AI.rawimpulsejointset_jointConfigureMotor(this.__wbg_ptr, A2, I2, g2, C2, Q2, B2);
  }
  jointContactsEnabled(A2) {
    return 0 !== AI.rawimpulsejointset_jointContactsEnabled(this.__wbg_ptr, A2);
  }
  jointLimitsEnabled(A2, I2) {
    return 0 !== AI.rawimpulsejointset_jointLimitsEnabled(this.__wbg_ptr, A2, I2);
  }
  jointLimitsMax(A2, I2) {
    return AI.rawimpulsejointset_jointLimitsMax(this.__wbg_ptr, A2, I2);
  }
  jointLimitsMin(A2, I2) {
    return AI.rawimpulsejointset_jointLimitsMin(this.__wbg_ptr, A2, I2);
  }
  jointSetAnchor1(A2, I2) {
    YA(I2, O), AI.rawimpulsejointset_jointSetAnchor1(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  jointSetAnchor2(A2, I2) {
    YA(I2, O), AI.rawimpulsejointset_jointSetAnchor2(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  jointSetContactsEnabled(A2, I2) {
    AI.rawimpulsejointset_jointSetContactsEnabled(this.__wbg_ptr, A2, I2);
  }
  jointSetFrameX1(A2, I2) {
    YA(I2, q), AI.rawimpulsejointset_jointSetFrameX1(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  jointSetFrameX2(A2, I2) {
    YA(I2, q), AI.rawimpulsejointset_jointSetFrameX2(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  jointSetLimits(A2, I2, g2, C2) {
    AI.rawimpulsejointset_jointSetLimits(this.__wbg_ptr, A2, I2, g2, C2);
  }
  jointSetLocalFrame1(A2, I2, g2) {
    YA(I2, O), YA(g2, q), AI.rawimpulsejointset_jointSetLocalFrame1(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr);
  }
  jointSetLocalFrame2(A2, I2, g2) {
    YA(I2, O), YA(g2, q), AI.rawimpulsejointset_jointSetLocalFrame2(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr);
  }
  jointSetMotorMaxForce(A2, I2, g2) {
    AI.rawimpulsejointset_jointSetMotorMaxForce(this.__wbg_ptr, A2, I2, g2);
  }
  jointType(A2) {
    return AI.rawimpulsejointset_jointType(this.__wbg_ptr, A2);
  }
  len() {
    return AI.rawimpulsejointset_len(this.__wbg_ptr) >>> 0;
  }
  constructor() {
    const A2 = AI.rawimpulsejointset_new();
    return this.__wbg_ptr = A2, $.register(this, this.__wbg_ptr, this), this;
  }
  remove(A2, I2) {
    AI.rawimpulsejointset_remove(this.__wbg_ptr, A2, I2);
  }
};
Symbol.dispose && (h.prototype[Symbol.dispose] = h.prototype.free);
var y = class _y {
  static __wrap(A2) {
    const I2 = Object.create(_y.prototype);
    return I2.__wbg_ptr = A2, AA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, AA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawintegrationparameters_free(A2, 0);
  }
  get contact_erp() {
    return AI.rawintegrationparameters_contact_erp(this.__wbg_ptr);
  }
  get dt() {
    return AI.rawintegrationparameters_dt(this.__wbg_ptr);
  }
  get lengthUnit() {
    return AI.rawintegrationparameters_lengthUnit(this.__wbg_ptr);
  }
  get maxCcdSubsteps() {
    return AI.rawintegrationparameters_maxCcdSubsteps(this.__wbg_ptr) >>> 0;
  }
  constructor() {
    const A2 = AI.rawintegrationparameters_new();
    return this.__wbg_ptr = A2, AA.register(this, this.__wbg_ptr, this), this;
  }
  get normalizedAllowedLinearError() {
    return AI.rawintegrationparameters_normalizedAllowedLinearError(this.__wbg_ptr);
  }
  get normalizedPredictionDistance() {
    return AI.rawintegrationparameters_normalizedPredictionDistance(this.__wbg_ptr);
  }
  get numInternalPgsIterations() {
    return AI.rawintegrationparameters_numInternalPgsIterations(this.__wbg_ptr) >>> 0;
  }
  get numSolverIterations() {
    return AI.rawintegrationparameters_numSolverIterations(this.__wbg_ptr) >>> 0;
  }
  set contact_natural_frequency(A2) {
    AI.rawintegrationparameters_set_contact_natural_frequency(this.__wbg_ptr, A2);
  }
  set dt(A2) {
    AI.rawintegrationparameters_set_dt(this.__wbg_ptr, A2);
  }
  set lengthUnit(A2) {
    AI.rawintegrationparameters_set_lengthUnit(this.__wbg_ptr, A2);
  }
  set maxCcdSubsteps(A2) {
    AI.rawintegrationparameters_set_maxCcdSubsteps(this.__wbg_ptr, A2);
  }
  set normalizedAllowedLinearError(A2) {
    AI.rawintegrationparameters_set_normalizedAllowedLinearError(this.__wbg_ptr, A2);
  }
  set normalizedPredictionDistance(A2) {
    AI.rawintegrationparameters_set_normalizedPredictionDistance(this.__wbg_ptr, A2);
  }
  set numInternalPgsIterations(A2) {
    AI.rawintegrationparameters_set_numInternalPgsIterations(this.__wbg_ptr, A2);
  }
  set numSolverIterations(A2) {
    AI.rawintegrationparameters_set_numSolverIterations(this.__wbg_ptr, A2);
  }
  set softBodiesContactStiffening(A2) {
    AI.rawintegrationparameters_set_softBodiesContactStiffening(this.__wbg_ptr, A2);
  }
  set softBodiesFemLinearTolerance(A2) {
    AI.rawintegrationparameters_set_softBodiesFemLinearTolerance(this.__wbg_ptr, A2);
  }
  set softBodiesFemMaxDenseDofs(A2) {
    AI.rawintegrationparameters_set_softBodiesFemMaxDenseDofs(this.__wbg_ptr, A2);
  }
  set softBodiesFemMaxLinearIterations(A2) {
    AI.rawintegrationparameters_set_softBodiesFemMaxLinearIterations(this.__wbg_ptr, A2);
  }
  set softBodiesMaxExtraSubsteps(A2) {
    AI.rawintegrationparameters_set_softBodiesMaxExtraSubsteps(this.__wbg_ptr, A2);
  }
  set softBodiesRecovery(A2) {
    YA(A2, x), AI.rawintegrationparameters_set_softBodiesRecovery(this.__wbg_ptr, A2.__wbg_ptr);
  }
  set softBodiesResweepStrain(A2) {
    AI.rawintegrationparameters_set_softBodiesResweepStrain(this.__wbg_ptr, A2);
  }
  get softBodiesContactStiffening() {
    return AI.rawintegrationparameters_softBodiesContactStiffening(this.__wbg_ptr);
  }
  get softBodiesFemLinearTolerance() {
    return AI.rawintegrationparameters_softBodiesFemLinearTolerance(this.__wbg_ptr);
  }
  get softBodiesFemMaxDenseDofs() {
    return AI.rawintegrationparameters_softBodiesFemMaxDenseDofs(this.__wbg_ptr) >>> 0;
  }
  get softBodiesFemMaxLinearIterations() {
    return AI.rawintegrationparameters_softBodiesFemMaxLinearIterations(this.__wbg_ptr) >>> 0;
  }
  get softBodiesMaxExtraSubsteps() {
    return AI.rawintegrationparameters_softBodiesMaxExtraSubsteps(this.__wbg_ptr) >>> 0;
  }
  get softBodiesRecovery() {
    const A2 = AI.rawintegrationparameters_softBodiesRecovery(this.__wbg_ptr);
    return x.__wrap(A2);
  }
  get softBodiesResweepStrain() {
    return AI.rawintegrationparameters_softBodiesResweepStrain(this.__wbg_ptr);
  }
};
Symbol.dispose && (y.prototype[Symbol.dispose] = y.prototype.free);
var G = class _G {
  static __wrap(A2) {
    const I2 = Object.create(_G.prototype);
    return I2.__wbg_ptr = A2, IA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, IA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawislandmanager_free(A2, 0);
  }
  forEachActiveRigidBodyHandle(A2) {
    try {
      AI.rawislandmanager_forEachActiveRigidBodyHandle(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  constructor() {
    const A2 = AI.rawislandmanager_new();
    return this.__wbg_ptr = A2, IA.register(this, this.__wbg_ptr, this), this;
  }
};
Symbol.dispose && (G.prototype[Symbol.dispose] = G.prototype.free);
var N = Object.freeze({ LinX: 0, 0: "LinX", LinY: 1, 1: "LinY", AngX: 2, 2: "AngX" });
var F = Object.freeze({ Revolute: 0, 0: "Revolute", Fixed: 1, 1: "Fixed", Prismatic: 2, 2: "Prismatic", Rope: 3, 3: "Rope", Spring: 4, 4: "Spring", Generic: 5, 5: "Generic" });
var K = class {
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, gA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawkinematiccharactercontroller_free(A2, 0);
  }
  autostepEnabled() {
    return 0 !== AI.rawkinematiccharactercontroller_autostepEnabled(this.__wbg_ptr);
  }
  autostepIncludesDynamicBodies() {
    const A2 = AI.rawkinematiccharactercontroller_autostepIncludesDynamicBodies(this.__wbg_ptr);
    return 16777215 === A2 ? void 0 : 0 !== A2;
  }
  autostepMaxHeight() {
    const A2 = AI.rawkinematiccharactercontroller_autostepMaxHeight(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  autostepMinWidth() {
    const A2 = AI.rawkinematiccharactercontroller_autostepMinWidth(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  computeColliderMovement(I2, g2, Q2, B2, E2, i2, D2, o2, w2, S2, h2, y2) {
    try {
      YA(g2, A), YA(Q2, M), YA(B2, L), YA(E2, C), YA(D2, O), AI.rawkinematiccharactercontroller_computeColliderMovement(this.__wbg_ptr, I2, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2, D2.__wbg_ptr, o2, jA(w2) ? Number.MAX_SAFE_INTEGER : Math.fround(w2), S2, jA(h2) ? Number.MAX_SAFE_INTEGER : h2 >>> 0, LA(y2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  computedCollision(A2, I2) {
    YA(I2, g);
    return 0 !== AI.rawkinematiccharactercontroller_computedCollision(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  computedGrounded() {
    return 0 !== AI.rawkinematiccharactercontroller_computedGrounded(this.__wbg_ptr);
  }
  computedMovement(A2) {
    try {
      AI.rawkinematiccharactercontroller_computedMovement(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  disableAutostep() {
    AI.rawkinematiccharactercontroller_disableAutostep(this.__wbg_ptr);
  }
  disableSnapToGround() {
    AI.rawkinematiccharactercontroller_disableSnapToGround(this.__wbg_ptr);
  }
  enableAutostep(A2, I2, g2) {
    AI.rawkinematiccharactercontroller_enableAutostep(this.__wbg_ptr, A2, I2, g2);
  }
  enableSnapToGround(A2) {
    AI.rawkinematiccharactercontroller_enableSnapToGround(this.__wbg_ptr, A2);
  }
  maxSlopeClimbAngle() {
    return AI.rawkinematiccharactercontroller_maxSlopeClimbAngle(this.__wbg_ptr);
  }
  minSlopeSlideAngle() {
    return AI.rawkinematiccharactercontroller_minSlopeSlideAngle(this.__wbg_ptr);
  }
  constructor(A2) {
    const I2 = AI.rawkinematiccharactercontroller_new(A2);
    return this.__wbg_ptr = I2, gA.register(this, this.__wbg_ptr, this), this;
  }
  normalNudgeFactor() {
    return AI.rawkinematiccharactercontroller_normalNudgeFactor(this.__wbg_ptr);
  }
  numComputedCollisions() {
    return AI.rawkinematiccharactercontroller_numComputedCollisions(this.__wbg_ptr) >>> 0;
  }
  offset() {
    return AI.rawkinematiccharactercontroller_offset(this.__wbg_ptr);
  }
  setMaxSlopeClimbAngle(A2) {
    AI.rawkinematiccharactercontroller_setMaxSlopeClimbAngle(this.__wbg_ptr, A2);
  }
  setMinSlopeSlideAngle(A2) {
    AI.rawkinematiccharactercontroller_setMinSlopeSlideAngle(this.__wbg_ptr, A2);
  }
  setNormalNudgeFactor(A2) {
    AI.rawkinematiccharactercontroller_setNormalNudgeFactor(this.__wbg_ptr, A2);
  }
  setOffset(A2) {
    AI.rawkinematiccharactercontroller_setOffset(this.__wbg_ptr, A2);
  }
  setSlideEnabled(A2) {
    AI.rawkinematiccharactercontroller_setSlideEnabled(this.__wbg_ptr, A2);
  }
  setUp(A2) {
    YA(A2, O), AI.rawkinematiccharactercontroller_setUp(this.__wbg_ptr, A2.__wbg_ptr);
  }
  slideEnabled() {
    return 0 !== AI.rawkinematiccharactercontroller_slideEnabled(this.__wbg_ptr);
  }
  snapToGroundDistance() {
    const A2 = AI.rawkinematiccharactercontroller_snapToGroundDistance(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  snapToGroundEnabled() {
    return 0 !== AI.rawkinematiccharactercontroller_snapToGroundEnabled(this.__wbg_ptr);
  }
  up() {
    const A2 = AI.rawkinematiccharactercontroller_up(this.__wbg_ptr);
    return O.__wrap(A2);
  }
};
Symbol.dispose && (K.prototype[Symbol.dispose] = K.prototype.free), Object.freeze({ AccelerationBased: 0, 0: "AccelerationBased", ForceBased: 1, 1: "ForceBased" });
var s = class _s {
  static __wrap(A2) {
    const I2 = Object.create(_s.prototype);
    return I2.__wbg_ptr = A2, CA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, CA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawmultibodyjointset_free(A2, 0);
  }
  contains(A2) {
    return 0 !== AI.rawmultibodyjointset_contains(this.__wbg_ptr, A2);
  }
  createJoint(A2, I2, g2, C2) {
    YA(A2, S);
    return AI.rawmultibodyjointset_createJoint(this.__wbg_ptr, A2.__wbg_ptr, I2, g2, C2);
  }
  forEachJointAttachedToRigidBody(A2, I2) {
    try {
      AI.rawmultibodyjointset_forEachJointAttachedToRigidBody(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  forEachJointHandle(A2) {
    try {
      AI.rawmultibodyjointset_forEachJointHandle(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  jointAnchor1(A2) {
    const I2 = AI.rawmultibodyjointset_jointAnchor1(this.__wbg_ptr, A2);
    return O.__wrap(I2);
  }
  jointAnchor2(A2) {
    const I2 = AI.rawmultibodyjointset_jointAnchor2(this.__wbg_ptr, A2);
    return O.__wrap(I2);
  }
  jointContactsEnabled(A2) {
    return 0 !== AI.rawmultibodyjointset_jointContactsEnabled(this.__wbg_ptr, A2);
  }
  jointFrameX1(A2) {
    const I2 = AI.rawmultibodyjointset_jointFrameX1(this.__wbg_ptr, A2);
    return q.__wrap(I2);
  }
  jointFrameX2(A2) {
    const I2 = AI.rawmultibodyjointset_jointFrameX2(this.__wbg_ptr, A2);
    return q.__wrap(I2);
  }
  jointLimitsEnabled(A2, I2) {
    return 0 !== AI.rawmultibodyjointset_jointLimitsEnabled(this.__wbg_ptr, A2, I2);
  }
  jointLimitsMax(A2, I2) {
    return AI.rawmultibodyjointset_jointLimitsMax(this.__wbg_ptr, A2, I2);
  }
  jointLimitsMin(A2, I2) {
    return AI.rawmultibodyjointset_jointLimitsMin(this.__wbg_ptr, A2, I2);
  }
  jointSetContactsEnabled(A2, I2) {
    AI.rawmultibodyjointset_jointSetContactsEnabled(this.__wbg_ptr, A2, I2);
  }
  jointType(A2) {
    return AI.rawmultibodyjointset_jointType(this.__wbg_ptr, A2);
  }
  constructor() {
    const A2 = AI.rawmultibodyjointset_new();
    return this.__wbg_ptr = A2, CA.register(this, this.__wbg_ptr, this), this;
  }
  remove(A2, I2) {
    AI.rawmultibodyjointset_remove(this.__wbg_ptr, A2, I2);
  }
};
Symbol.dispose && (s.prototype[Symbol.dispose] = s.prototype.free);
var M = class _M {
  static __wrap(A2) {
    const I2 = Object.create(_M.prototype);
    return I2.__wbg_ptr = A2, QA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, QA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawnarrowphase_free(A2, 0);
  }
  contact_pair(A2, I2) {
    const g2 = AI.rawnarrowphase_contact_pair(this.__wbg_ptr, A2, I2);
    return 0 === g2 ? void 0 : i.__wrap(g2);
  }
  contact_pairs_with(A2, I2) {
    AI.rawnarrowphase_contact_pairs_with(this.__wbg_ptr, A2, cA(I2));
  }
  intersection_pair(A2, I2) {
    return 0 !== AI.rawnarrowphase_intersection_pair(this.__wbg_ptr, A2, I2);
  }
  intersection_pairs_with(A2, I2) {
    AI.rawnarrowphase_intersection_pairs_with(this.__wbg_ptr, A2, cA(I2));
  }
  constructor() {
    const A2 = AI.rawnarrowphase_new();
    return this.__wbg_ptr = A2, QA.register(this, this.__wbg_ptr, this), this;
  }
};
Symbol.dispose && (M.prototype[Symbol.dispose] = M.prototype.free);
var U = class {
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, BA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawphysicspipeline_free(A2, 0);
  }
  is_profiler_enabled() {
    return 0 !== AI.rawphysicspipeline_is_profiler_enabled(this.__wbg_ptr);
  }
  constructor() {
    const A2 = AI.rawphysicspipeline_new();
    return this.__wbg_ptr = A2, BA.register(this, this.__wbg_ptr, this), this;
  }
  set_profiler_enabled(A2) {
    AI.rawphysicspipeline_set_profiler_enabled(this.__wbg_ptr, A2);
  }
  stepWithEvents(g2, Q2, B2, E2, i2, D2, o2, S2, N2, F2, K2, U2, k2, R2, J2) {
    YA(g2, O), YA(Q2, y), YA(B2, G), YA(E2, A), YA(i2, M), YA(D2, L), YA(o2, C), YA(S2, n), YA(N2, h), YA(F2, s), YA(K2, I), YA(U2, w), AI.rawphysicspipeline_stepWithEvents(this.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2.__wbg_ptr, D2.__wbg_ptr, o2.__wbg_ptr, S2.__wbg_ptr, N2.__wbg_ptr, F2.__wbg_ptr, K2.__wbg_ptr, U2.__wbg_ptr, cA(k2), cA(R2), cA(J2));
  }
  step(g2, Q2, B2, E2, i2, D2, o2, w2, S2, N2, F2) {
    YA(g2, O), YA(Q2, y), YA(B2, G), YA(E2, A), YA(i2, M), YA(D2, L), YA(o2, C), YA(w2, n), YA(S2, h), YA(N2, s), YA(F2, I), AI.rawphysicspipeline_step(this.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2.__wbg_ptr, D2.__wbg_ptr, o2.__wbg_ptr, w2.__wbg_ptr, S2.__wbg_ptr, N2.__wbg_ptr, F2.__wbg_ptr);
  }
  timing_broad_phase() {
    return AI.rawphysicspipeline_timing_broad_phase(this.__wbg_ptr);
  }
  timing_ccd_broad_phase() {
    return AI.rawphysicspipeline_timing_ccd_broad_phase(this.__wbg_ptr);
  }
  timing_ccd() {
    return AI.rawphysicspipeline_timing_ccd(this.__wbg_ptr);
  }
  timing_ccd_narrow_phase() {
    return AI.rawphysicspipeline_timing_ccd_narrow_phase(this.__wbg_ptr);
  }
  timing_ccd_solver() {
    return AI.rawphysicspipeline_timing_ccd_solver(this.__wbg_ptr);
  }
  timing_ccd_toi_computation() {
    return AI.rawphysicspipeline_timing_ccd_toi_computation(this.__wbg_ptr);
  }
  timing_collision_detection() {
    return AI.rawphysicspipeline_timing_collision_detection(this.__wbg_ptr);
  }
  timing_island_construction() {
    return AI.rawphysicspipeline_timing_island_construction(this.__wbg_ptr);
  }
  timing_narrow_phase() {
    return AI.rawphysicspipeline_timing_narrow_phase(this.__wbg_ptr);
  }
  timing_solver() {
    return AI.rawphysicspipeline_timing_solver(this.__wbg_ptr);
  }
  timing_step() {
    return AI.rawphysicspipeline_timing_step(this.__wbg_ptr);
  }
  timing_user_changes() {
    return AI.rawphysicspipeline_timing_user_changes(this.__wbg_ptr);
  }
  timing_velocity_assembly() {
    return AI.rawphysicspipeline_timing_velocity_assembly(this.__wbg_ptr);
  }
  timing_velocity_resolution() {
    return AI.rawphysicspipeline_timing_velocity_resolution(this.__wbg_ptr);
  }
  timing_velocity_update() {
    return AI.rawphysicspipeline_timing_velocity_update(this.__wbg_ptr);
  }
  timing_velocity_writeback() {
    return AI.rawphysicspipeline_timing_velocity_writeback(this.__wbg_ptr);
  }
};
Symbol.dispose && (U.prototype[Symbol.dispose] = U.prototype.free);
var k = class {
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, EA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawpidcontroller_free(A2, 0);
  }
  angular_correction(A2, I2, g2, C2, Q2) {
    YA(I2, L);
    return AI.rawpidcontroller_angular_correction(this.__wbg_ptr, A2, I2.__wbg_ptr, g2, C2, Q2);
  }
  apply_angular_correction(A2, I2, g2, C2, Q2) {
    YA(I2, L), AI.rawpidcontroller_apply_angular_correction(this.__wbg_ptr, A2, I2.__wbg_ptr, g2, C2, Q2);
  }
  apply_linear_correction(A2, I2, g2, C2, Q2) {
    YA(I2, L), YA(C2, O), YA(Q2, O), AI.rawpidcontroller_apply_linear_correction(this.__wbg_ptr, A2, I2.__wbg_ptr, g2, C2.__wbg_ptr, Q2.__wbg_ptr);
  }
  linear_correction(A2, I2, g2, C2, Q2, B2) {
    try {
      YA(I2, L), YA(C2, O), YA(Q2, O), AI.rawpidcontroller_linear_correction(this.__wbg_ptr, A2, I2.__wbg_ptr, g2, C2.__wbg_ptr, Q2.__wbg_ptr, LA(B2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  constructor(A2, I2, g2, C2) {
    const Q2 = AI.rawpidcontroller_new(A2, I2, g2, C2);
    return this.__wbg_ptr = Q2, EA.register(this, this.__wbg_ptr, this), this;
  }
  reset_integrals() {
    AI.rawpidcontroller_reset_integrals(this.__wbg_ptr);
  }
  set_axes_mask(A2) {
    AI.rawpidcontroller_set_axes_mask(this.__wbg_ptr, A2);
  }
  set_kd(A2, I2) {
    AI.rawpidcontroller_set_kd(this.__wbg_ptr, A2, I2);
  }
  set_ki(A2, I2) {
    AI.rawpidcontroller_set_ki(this.__wbg_ptr, A2, I2);
  }
  set_kp(A2, I2) {
    AI.rawpidcontroller_set_kp(this.__wbg_ptr, A2, I2);
  }
};
Symbol.dispose && (k.prototype[Symbol.dispose] = k.prototype.free);
var R = class _R {
  static __wrap(A2) {
    const I2 = Object.create(_R.prototype);
    return I2.__wbg_ptr = A2, iA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, iA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawpointcolliderprojection_free(A2, 0);
  }
  colliderHandle() {
    return AI.rawpointcolliderprojection_colliderHandle(this.__wbg_ptr);
  }
  featureId() {
    const A2 = AI.rawpointcolliderprojection_featureId(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  featureType() {
    return AI.rawpointcolliderprojection_featureType(this.__wbg_ptr);
  }
  isInside() {
    return 0 !== AI.rawpointcolliderprojection_isInside(this.__wbg_ptr);
  }
  point(A2) {
    try {
      AI.rawpointcolliderprojection_point(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
};
Symbol.dispose && (R.prototype[Symbol.dispose] = R.prototype.free);
var J = class _J {
  static __wrap(A2) {
    const I2 = Object.create(_J.prototype);
    return I2.__wbg_ptr = A2, DA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, DA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawpointprojection_free(A2, 0);
  }
  isInside() {
    return 0 !== AI.rawpointprojection_isInside(this.__wbg_ptr);
  }
  point(A2) {
    try {
      AI.rawpointprojection_point(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
};
Symbol.dispose && (J.prototype[Symbol.dispose] = J.prototype.free);
var a = class _a {
  static __wrap(A2) {
    const I2 = Object.create(_a.prototype);
    return I2.__wbg_ptr = A2, oA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, oA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawraycolliderhit_free(A2, 0);
  }
  colliderHandle() {
    return AI.rawraycolliderhit_colliderHandle(this.__wbg_ptr);
  }
  timeOfImpact() {
    return AI.rawraycolliderhit_timeOfImpact(this.__wbg_ptr);
  }
};
Symbol.dispose && (a.prototype[Symbol.dispose] = a.prototype.free);
var c = class _c {
  static __wrap(A2) {
    const I2 = Object.create(_c.prototype);
    return I2.__wbg_ptr = A2, wA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, wA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawraycolliderintersection_free(A2, 0);
  }
  colliderHandle() {
    return AI.rawraycolliderintersection_colliderHandle(this.__wbg_ptr);
  }
  featureId() {
    const A2 = AI.rawraycolliderintersection_featureId(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  featureType() {
    return AI.rawraycolliderintersection_featureType(this.__wbg_ptr);
  }
  normal(A2) {
    try {
      AI.rawraycolliderintersection_normal(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  time_of_impact() {
    return AI.rawraycolliderintersection_time_of_impact(this.__wbg_ptr);
  }
};
Symbol.dispose && (c.prototype[Symbol.dispose] = c.prototype.free);
var Y = class _Y {
  static __wrap(A2) {
    const I2 = Object.create(_Y.prototype);
    return I2.__wbg_ptr = A2, SA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, SA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawrayintersection_free(A2, 0);
  }
  featureId() {
    const A2 = AI.rawrayintersection_featureId(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  featureType() {
    return AI.rawrayintersection_featureType(this.__wbg_ptr);
  }
  normal(A2) {
    try {
      AI.rawrayintersection_normal(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  time_of_impact() {
    return AI.rawrayintersection_time_of_impact(this.__wbg_ptr);
  }
};
Symbol.dispose && (Y.prototype[Symbol.dispose] = Y.prototype.free);
var L = class _L {
  static __wrap(A2) {
    const I2 = Object.create(_L.prototype);
    return I2.__wbg_ptr = A2, hA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, hA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawrigidbodyset_free(A2, 0);
  }
  contains(A2) {
    return 0 !== AI.rawrigidbodyset_contains(this.__wbg_ptr, A2);
  }
  createRigidBody(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2, h2, y2, G2, N2, F2, K2, s2, M2, U2, k2, R2) {
    YA(I2, O), YA(g2, q), YA(E2, O), YA(i2, O);
    return AI.rawrigidbodyset_createRigidBody(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2, Q2, B2, E2.__wbg_ptr, i2.__wbg_ptr, D2, o2, w2, S2, h2, y2, G2, N2, F2, K2, s2, M2, U2, k2, R2);
  }
  forEachRigidBodyHandle(A2) {
    try {
      AI.rawrigidbodyset_forEachRigidBodyHandle(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  len() {
    return AI.rawrigidbodyset_len(this.__wbg_ptr) >>> 0;
  }
  constructor() {
    const A2 = AI.rawrigidbodyset_new();
    return this.__wbg_ptr = A2, hA.register(this, this.__wbg_ptr, this), this;
  }
  propagateModifiedBodyPositionsToColliders(A2) {
    YA(A2, C), AI.rawrigidbodyset_propagateModifiedBodyPositionsToColliders(this.__wbg_ptr, A2.__wbg_ptr);
  }
  rbAddForceAtPoint(A2, I2, g2, C2) {
    YA(I2, O), YA(g2, O), AI.rawrigidbodyset_rbAddForceAtPoint(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2);
  }
  rbAddForce(A2, I2, g2) {
    YA(I2, O), AI.rawrigidbodyset_rbAddForce(this.__wbg_ptr, A2, I2.__wbg_ptr, g2);
  }
  rbAddTorque(A2, I2, g2) {
    AI.rawrigidbodyset_rbAddTorque(this.__wbg_ptr, A2, I2, g2);
  }
  rbAdditionalPgsIterations(A2) {
    return AI.rawrigidbodyset_rbAdditionalPgsIterations(this.__wbg_ptr, A2) >>> 0;
  }
  rbAdditionalSolverIterations(A2) {
    return AI.rawrigidbodyset_rbAdditionalSolverIterations(this.__wbg_ptr, A2) >>> 0;
  }
  rbAngularDamping(A2) {
    return AI.rawrigidbodyset_rbAngularDamping(this.__wbg_ptr, A2);
  }
  rbAngvel(A2) {
    return AI.rawrigidbodyset_rbAngvel(this.__wbg_ptr, A2);
  }
  rbApplyImpulseAtPoint(A2, I2, g2, C2) {
    YA(I2, O), YA(g2, O), AI.rawrigidbodyset_rbApplyImpulseAtPoint(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2);
  }
  rbApplyImpulse(A2, I2, g2) {
    YA(I2, O), AI.rawrigidbodyset_rbApplyImpulse(this.__wbg_ptr, A2, I2.__wbg_ptr, g2);
  }
  rbApplyTorqueImpulse(A2, I2, g2) {
    AI.rawrigidbodyset_rbApplyTorqueImpulse(this.__wbg_ptr, A2, I2, g2);
  }
  rbBodyType(A2) {
    return AI.rawrigidbodyset_rbBodyType(this.__wbg_ptr, A2);
  }
  rbCollider(A2, I2) {
    return AI.rawrigidbodyset_rbCollider(this.__wbg_ptr, A2, I2);
  }
  rbDominanceGroup(A2) {
    return AI.rawrigidbodyset_rbDominanceGroup(this.__wbg_ptr, A2);
  }
  rbEffectiveAngularInertia(A2) {
    return AI.rawrigidbodyset_rbEffectiveAngularInertia(this.__wbg_ptr, A2);
  }
  rbEffectiveInvMass(A2, I2) {
    try {
      AI.rawrigidbodyset_rbEffectiveInvMass(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  rbEffectiveWorldInvInertia(A2) {
    return AI.rawrigidbodyset_rbEffectiveWorldInvInertia(this.__wbg_ptr, A2);
  }
  rbEnableCcd(A2, I2) {
    AI.rawrigidbodyset_rbEnableCcd(this.__wbg_ptr, A2, I2);
  }
  rbGravityScale(A2) {
    return AI.rawrigidbodyset_rbGravityScale(this.__wbg_ptr, A2);
  }
  rbInvMass(A2) {
    return AI.rawrigidbodyset_rbInvMass(this.__wbg_ptr, A2);
  }
  rbInvPrincipalInertia(A2) {
    return AI.rawrigidbodyset_rbInvPrincipalInertia(this.__wbg_ptr, A2);
  }
  rbIsCcdEnabled(A2) {
    return 0 !== AI.rawrigidbodyset_rbIsCcdEnabled(this.__wbg_ptr, A2);
  }
  rbIsDynamic(A2) {
    return 0 !== AI.rawrigidbodyset_rbIsDynamic(this.__wbg_ptr, A2);
  }
  rbIsEnabled(A2) {
    return 0 !== AI.rawrigidbodyset_rbIsEnabled(this.__wbg_ptr, A2);
  }
  rbIsFixed(A2) {
    return 0 !== AI.rawrigidbodyset_rbIsFixed(this.__wbg_ptr, A2);
  }
  rbIsKinematic(A2) {
    return 0 !== AI.rawrigidbodyset_rbIsKinematic(this.__wbg_ptr, A2);
  }
  rbIsMoving(A2) {
    return 0 !== AI.rawrigidbodyset_rbIsMoving(this.__wbg_ptr, A2);
  }
  rbIsSleeping(A2) {
    return 0 !== AI.rawrigidbodyset_rbIsSleeping(this.__wbg_ptr, A2);
  }
  rbIsSoftFrame(A2) {
    return 0 !== AI.rawrigidbodyset_rbIsSoftFrame(this.__wbg_ptr, A2);
  }
  rbLinearDamping(A2) {
    return AI.rawrigidbodyset_rbLinearDamping(this.__wbg_ptr, A2);
  }
  rbLinvel(A2, I2) {
    try {
      AI.rawrigidbodyset_rbLinvel(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  rbLocalCom(A2, I2) {
    try {
      AI.rawrigidbodyset_rbLocalCom(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  rbLockRotations(A2, I2, g2) {
    AI.rawrigidbodyset_rbLockRotations(this.__wbg_ptr, A2, I2, g2);
  }
  rbLockTranslations(A2, I2, g2) {
    AI.rawrigidbodyset_rbLockTranslations(this.__wbg_ptr, A2, I2, g2);
  }
  rbMass(A2) {
    return AI.rawrigidbodyset_rbMass(this.__wbg_ptr, A2);
  }
  rbNextRotation(A2) {
    return AI.rawrigidbodyset_rbNextRotation(this.__wbg_ptr, A2);
  }
  rbNextTranslation(A2, I2) {
    try {
      AI.rawrigidbodyset_rbNextTranslation(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  rbNumColliders(A2) {
    return AI.rawrigidbodyset_rbNumColliders(this.__wbg_ptr, A2) >>> 0;
  }
  rbPrincipalInertia(A2) {
    return AI.rawrigidbodyset_rbPrincipalInertia(this.__wbg_ptr, A2);
  }
  rbRecomputeMassPropertiesFromColliders(A2, I2) {
    YA(I2, C), AI.rawrigidbodyset_rbRecomputeMassPropertiesFromColliders(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  rbResetForces(A2, I2) {
    AI.rawrigidbodyset_rbResetForces(this.__wbg_ptr, A2, I2);
  }
  rbResetTorques(A2, I2) {
    AI.rawrigidbodyset_rbResetTorques(this.__wbg_ptr, A2, I2);
  }
  rbRotation(A2) {
    return AI.rawrigidbodyset_rbRotation(this.__wbg_ptr, A2);
  }
  rbSetAdditionalMassProperties(A2, I2, g2, C2, Q2) {
    YA(g2, O), AI.rawrigidbodyset_rbSetAdditionalMassProperties(this.__wbg_ptr, A2, I2, g2.__wbg_ptr, C2, Q2);
  }
  rbSetAdditionalMass(A2, I2, g2) {
    AI.rawrigidbodyset_rbSetAdditionalMass(this.__wbg_ptr, A2, I2, g2);
  }
  rbSetAdditionalPgsIterations(A2, I2) {
    AI.rawrigidbodyset_rbSetAdditionalPgsIterations(this.__wbg_ptr, A2, I2);
  }
  rbSetAdditionalSolverIterations(A2, I2) {
    AI.rawrigidbodyset_rbSetAdditionalSolverIterations(this.__wbg_ptr, A2, I2);
  }
  rbSetAngularDamping(A2, I2) {
    AI.rawrigidbodyset_rbSetAngularDamping(this.__wbg_ptr, A2, I2);
  }
  rbSetAngvel(A2, I2, g2) {
    AI.rawrigidbodyset_rbSetAngvel(this.__wbg_ptr, A2, I2, g2);
  }
  rbSetBodyType(A2, I2, g2) {
    AI.rawrigidbodyset_rbSetBodyType(this.__wbg_ptr, A2, I2, g2);
  }
  rbSetDominanceGroup(A2, I2) {
    AI.rawrigidbodyset_rbSetDominanceGroup(this.__wbg_ptr, A2, I2);
  }
  rbSetEnabledTranslations(A2, I2, g2, C2) {
    AI.rawrigidbodyset_rbSetEnabledTranslations(this.__wbg_ptr, A2, I2, g2, C2);
  }
  rbSetEnabled(A2, I2) {
    AI.rawrigidbodyset_rbSetEnabled(this.__wbg_ptr, A2, I2);
  }
  rbSetGravityScale(A2, I2, g2) {
    AI.rawrigidbodyset_rbSetGravityScale(this.__wbg_ptr, A2, I2, g2);
  }
  rbSetLinearDamping(A2, I2) {
    AI.rawrigidbodyset_rbSetLinearDamping(this.__wbg_ptr, A2, I2);
  }
  rbSetLinvel(A2, I2, g2) {
    YA(I2, O), AI.rawrigidbodyset_rbSetLinvel(this.__wbg_ptr, A2, I2.__wbg_ptr, g2);
  }
  rbSetNextKinematicRotation(A2, I2) {
    AI.rawrigidbodyset_rbSetNextKinematicRotation(this.__wbg_ptr, A2, I2);
  }
  rbSetNextKinematicTranslation(A2, I2, g2) {
    AI.rawrigidbodyset_rbSetNextKinematicTranslation(this.__wbg_ptr, A2, I2, g2);
  }
  rbSetRotation(A2, I2, g2) {
    AI.rawrigidbodyset_rbSetRotation(this.__wbg_ptr, A2, I2, g2);
  }
  rbSetSoftCcdPrediction(A2, I2) {
    AI.rawrigidbodyset_rbSetSoftCcdPrediction(this.__wbg_ptr, A2, I2);
  }
  rbSetTranslation(A2, I2, g2, C2) {
    AI.rawrigidbodyset_rbSetTranslation(this.__wbg_ptr, A2, I2, g2, C2);
  }
  rbSetUserData(A2, I2) {
    AI.rawrigidbodyset_rbSetUserData(this.__wbg_ptr, A2, I2);
  }
  rbSleep(A2) {
    AI.rawrigidbodyset_rbSleep(this.__wbg_ptr, A2);
  }
  rbSoftBody(A2) {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawrigidbodyset_rbSoftBody(C2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(C2 + 0, true), g2 = dA().getFloat64(C2 + 8, true);
      return 0 === I2 ? void 0 : g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  rbSoftCcdPrediction(A2) {
    return AI.rawrigidbodyset_rbSoftCcdPrediction(this.__wbg_ptr, A2);
  }
  rbSoftCluster(A2) {
    const I2 = AI.rawrigidbodyset_rbSoftCluster(this.__wbg_ptr, A2);
    return I2 === Number.MAX_SAFE_INTEGER ? void 0 : I2;
  }
  rbTranslation(A2, I2) {
    try {
      AI.rawrigidbodyset_rbTranslation(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  rbUserData(A2) {
    return AI.rawrigidbodyset_rbUserData(this.__wbg_ptr, A2) >>> 0;
  }
  rbUserForce(A2, I2) {
    try {
      AI.rawrigidbodyset_rbUserForce(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  rbUserTorque(A2) {
    return AI.rawrigidbodyset_rbUserTorque(this.__wbg_ptr, A2);
  }
  rbVelocityAtPoint(A2, I2, g2) {
    try {
      YA(I2, O), AI.rawrigidbodyset_rbVelocityAtPoint(this.__wbg_ptr, A2, I2.__wbg_ptr, LA(g2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  rbWakeUp(A2) {
    AI.rawrigidbodyset_rbWakeUp(this.__wbg_ptr, A2);
  }
  rbWorldCom(A2, I2) {
    try {
      AI.rawrigidbodyset_rbWorldCom(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  remove(A2, I2, g2, Q2, B2, E2) {
    YA(I2, G), YA(g2, C), YA(Q2, n), YA(B2, h), YA(E2, s), AI.rawrigidbodyset_remove(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr);
  }
};
Symbol.dispose && (L.prototype[Symbol.dispose] = L.prototype.free), Object.freeze({ Dynamic: 0, 0: "Dynamic", Fixed: 1, 1: "Fixed", KinematicPositionBased: 2, 2: "KinematicPositionBased", KinematicVelocityBased: 3, 3: "KinematicVelocityBased", SoftFrame: 4, 4: "SoftFrame" });
var q = class _q {
  static __wrap(A2) {
    const I2 = Object.create(_q.prototype);
    return I2.__wbg_ptr = A2, yA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, yA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawrotation_free(A2, 0);
  }
  get angle() {
    return AI.rawrotation_angle(this.__wbg_ptr);
  }
  static fromAngle(A2) {
    const I2 = AI.rawrotation_fromAngle(A2);
    return _q.__wrap(I2);
  }
  static identity() {
    const A2 = AI.rawrotation_identity();
    return _q.__wrap(A2);
  }
  get im() {
    return AI.rawrotation_im(this.__wbg_ptr);
  }
  get re() {
    return AI.rawrotation_re(this.__wbg_ptr);
  }
};
Symbol.dispose && (q.prototype[Symbol.dispose] = q.prototype.free);
var H = class {
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, GA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawserializationpipeline_free(A2, 0);
  }
  deserializeAll(A2) {
    const I2 = AI.rawserializationpipeline_deserializeAll(this.__wbg_ptr, cA(A2));
    return 0 === I2 ? void 0 : o.__wrap(I2);
  }
  constructor() {
    const A2 = AI.rawserializationpipeline_new();
    return this.__wbg_ptr = A2, GA.register(this, this.__wbg_ptr, this), this;
  }
  serializeAll(I2, g2, Q2, B2, E2, i2, D2, o2, w2, S2) {
    YA(I2, O), YA(g2, y), YA(Q2, G), YA(B2, A), YA(E2, M), YA(i2, L), YA(D2, C), YA(o2, n), YA(w2, h), YA(S2, s);
    return vA(AI.rawserializationpipeline_serializeAll(this.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2.__wbg_ptr, D2.__wbg_ptr, o2.__wbg_ptr, w2.__wbg_ptr, S2.__wbg_ptr));
  }
};
Symbol.dispose && (H.prototype[Symbol.dispose] = H.prototype.free);
var t = class _t {
  static __wrap(A2) {
    const I2 = Object.create(_t.prototype);
    return I2.__wbg_ptr = A2, NA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  static __unwrap(A2) {
    return A2 instanceof _t ? A2.__destroy_into_raw() : 0;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, NA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawshape_free(A2, 0);
  }
  static ball(A2) {
    const I2 = AI.rawshape_ball(A2);
    return _t.__wrap(I2);
  }
  static capsule(A2, I2) {
    const g2 = AI.rawshape_capsule(A2, I2);
    return _t.__wrap(g2);
  }
  castRayAndGetNormal(A2, I2, g2, C2, Q2, B2) {
    YA(A2, O), YA(I2, q), YA(g2, O), YA(C2, O);
    const E2 = AI.rawshape_castRayAndGetNormal(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2, B2);
    return 0 === E2 ? void 0 : Y.__wrap(E2);
  }
  castRay(A2, I2, g2, C2, Q2, B2) {
    YA(A2, O), YA(I2, q), YA(g2, O), YA(C2, O);
    return AI.rawshape_castRay(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2, B2);
  }
  castShape(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2) {
    YA(A2, O), YA(I2, q), YA(g2, O), YA(C2, _t), YA(Q2, O), YA(B2, q), YA(E2, O);
    const w2 = AI.rawshape_castShape(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2, D2, o2);
    return 0 === w2 ? void 0 : l.__wrap(w2);
  }
  compoundFlags() {
    const A2 = AI.rawshape_compoundFlags(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  compoundLen() {
    const A2 = AI.rawshape_compoundLen(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  compoundRotation(A2) {
    const I2 = AI.rawshape_compoundRotation(this.__wbg_ptr, A2);
    return 0 === I2 ? void 0 : q.__wrap(I2);
  }
  compoundShape(A2) {
    const I2 = AI.rawshape_compoundShape(this.__wbg_ptr, A2);
    return 0 === I2 ? void 0 : _t.__wrap(I2);
  }
  compoundTranslation(A2) {
    const I2 = AI.rawshape_compoundTranslation(this.__wbg_ptr, A2);
    return 0 === I2 ? void 0 : O.__wrap(I2);
  }
  static compound(A2, I2, g2, C2) {
    const Q2 = (function(A3, I3) {
      const g3 = I3(4 * A3.length, 4) >>> 0, C3 = dA();
      for (let I4 = 0; I4 < A3.length; I4++) C3.setUint32(g3 + 4 * I4, cA(A3[I4]), true);
      return II = A3.length, g3;
    })(A2, AI.__wbindgen_export3), B2 = II, E2 = zA(I2, AI.__wbindgen_export3), i2 = II, D2 = zA(g2, AI.__wbindgen_export3), o2 = II, w2 = AI.rawshape_compound(Q2, B2, E2, i2, D2, o2, C2);
    return _t.__wrap(w2);
  }
  contactShape(A2, I2, g2, C2, Q2, B2) {
    YA(A2, O), YA(I2, q), YA(g2, _t), YA(C2, O), YA(Q2, q);
    const E2 = AI.rawshape_contactShape(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2.__wbg_ptr, B2);
    return 0 === E2 ? void 0 : r.__wrap(E2);
  }
  containsPoint(A2, I2, g2) {
    YA(A2, O), YA(I2, q), YA(g2, O);
    return 0 !== AI.rawshape_containsPoint(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr);
  }
  static convexDecompositionWithParams(A2, I2, g2, C2) {
    const Q2 = zA(A2, AI.__wbindgen_export3), B2 = II, E2 = mA(I2, AI.__wbindgen_export3), i2 = II;
    YA(g2, b);
    const D2 = AI.rawshape_convexDecompositionWithParams(Q2, B2, E2, i2, g2.__wbg_ptr, C2);
    return 0 === D2 ? void 0 : _t.__wrap(D2);
  }
  static convexDecomposition(A2, I2, g2) {
    const C2 = zA(A2, AI.__wbindgen_export3), Q2 = II, B2 = mA(I2, AI.__wbindgen_export3), E2 = II, i2 = AI.rawshape_convexDecomposition(C2, Q2, B2, E2, g2);
    return 0 === i2 ? void 0 : _t.__wrap(i2);
  }
  static convexHull(A2) {
    const I2 = zA(A2, AI.__wbindgen_export3), g2 = II, C2 = AI.rawshape_convexHull(I2, g2);
    return 0 === C2 ? void 0 : _t.__wrap(C2);
  }
  static convexPolyline(A2) {
    const I2 = zA(A2, AI.__wbindgen_export3), g2 = II, C2 = AI.rawshape_convexPolyline(I2, g2);
    return 0 === C2 ? void 0 : _t.__wrap(C2);
  }
  static cuboid(A2, I2) {
    const g2 = AI.rawshape_cuboid(A2, I2);
    return _t.__wrap(g2);
  }
  halfExtents() {
    const A2 = AI.rawshape_halfExtents(this.__wbg_ptr);
    return 0 === A2 ? void 0 : O.__wrap(A2);
  }
  halfHeight() {
    const A2 = AI.rawshape_halfHeight(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  halfspaceNormal() {
    const A2 = AI.rawshape_halfspaceNormal(this.__wbg_ptr);
    return 0 === A2 ? void 0 : O.__wrap(A2);
  }
  static halfspace(A2) {
    YA(A2, O);
    const I2 = AI.rawshape_halfspace(A2.__wbg_ptr);
    return _t.__wrap(I2);
  }
  heightfieldHeights() {
    try {
      const g2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawshape_heightfieldHeights(g2, this.__wbg_ptr);
      var A2 = dA().getInt32(g2 + 0, true), I2 = dA().getInt32(g2 + 4, true);
      let C2;
      return 0 !== A2 && (C2 = qA(A2, I2).slice(), AI.__wbindgen_export2(A2, 4 * I2, 4)), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  heightfieldScale() {
    const A2 = AI.rawshape_heightfieldScale(this.__wbg_ptr);
    return 0 === A2 ? void 0 : O.__wrap(A2);
  }
  static heightfield(A2, I2) {
    const g2 = zA(A2, AI.__wbindgen_export3), C2 = II;
    YA(I2, O);
    const Q2 = AI.rawshape_heightfield(g2, C2, I2.__wbg_ptr);
    return _t.__wrap(Q2);
  }
  indices() {
    try {
      const g2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawshape_indices(g2, this.__wbg_ptr);
      var A2 = dA().getInt32(g2 + 0, true), I2 = dA().getInt32(g2 + 4, true);
      let C2;
      return 0 !== A2 && (C2 = tA(A2, I2).slice(), AI.__wbindgen_export2(A2, 4 * I2, 4)), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  intersectsRay(A2, I2, g2, C2, Q2) {
    YA(A2, O), YA(I2, q), YA(g2, O), YA(C2, O);
    return 0 !== AI.rawshape_intersectsRay(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2);
  }
  intersectsShape(A2, I2, g2, C2, Q2) {
    YA(A2, O), YA(I2, q), YA(g2, _t), YA(C2, O), YA(Q2, q);
    return 0 !== AI.rawshape_intersectsShape(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2.__wbg_ptr, Q2.__wbg_ptr);
  }
  polylineFlags() {
    const A2 = AI.rawshape_polylineFlags(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  static polyline(A2, I2, g2) {
    const C2 = zA(A2, AI.__wbindgen_export3), Q2 = II, B2 = mA(I2, AI.__wbindgen_export3), E2 = II, i2 = AI.rawshape_polyline(C2, Q2, B2, E2, g2);
    return _t.__wrap(i2);
  }
  projectPoint(A2, I2, g2, C2) {
    YA(A2, O), YA(I2, q), YA(g2, O);
    const Q2 = AI.rawshape_projectPoint(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2);
    return J.__wrap(Q2);
  }
  radius() {
    const A2 = AI.rawshape_radius(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  static roundConvexHull(A2, I2) {
    const g2 = zA(A2, AI.__wbindgen_export3), C2 = II, Q2 = AI.rawshape_roundConvexHull(g2, C2, I2);
    return 0 === Q2 ? void 0 : _t.__wrap(Q2);
  }
  static roundConvexPolyline(A2, I2) {
    const g2 = zA(A2, AI.__wbindgen_export3), C2 = II, Q2 = AI.rawshape_roundConvexPolyline(g2, C2, I2);
    return 0 === Q2 ? void 0 : _t.__wrap(Q2);
  }
  static roundCuboid(A2, I2, g2) {
    const C2 = AI.rawshape_roundCuboid(A2, I2, g2);
    return _t.__wrap(C2);
  }
  roundRadius() {
    const A2 = AI.rawshape_roundRadius(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  static roundTriangle(A2, I2, g2, C2) {
    YA(A2, O), YA(I2, O), YA(g2, O);
    const Q2 = AI.rawshape_roundTriangle(A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr, C2);
    return _t.__wrap(Q2);
  }
  static segment(A2, I2) {
    YA(A2, O), YA(I2, O);
    const g2 = AI.rawshape_segment(A2.__wbg_ptr, I2.__wbg_ptr);
    return _t.__wrap(g2);
  }
  shapeType() {
    return AI.rawshape_shapeType(this.__wbg_ptr);
  }
  triMeshFlags() {
    const A2 = AI.rawshape_triMeshFlags(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  static triangle(A2, I2, g2) {
    YA(A2, O), YA(I2, O), YA(g2, O);
    const C2 = AI.rawshape_triangle(A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr);
    return _t.__wrap(C2);
  }
  static trimesh(A2, I2, g2) {
    const C2 = zA(A2, AI.__wbindgen_export3), Q2 = II, B2 = mA(I2, AI.__wbindgen_export3), E2 = II, i2 = AI.rawshape_trimesh(C2, Q2, B2, E2, g2);
    return 0 === i2 ? void 0 : _t.__wrap(i2);
  }
  vertices() {
    try {
      const g2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawshape_vertices(g2, this.__wbg_ptr);
      var A2 = dA().getInt32(g2 + 0, true), I2 = dA().getInt32(g2 + 4, true);
      let C2;
      return 0 !== A2 && (C2 = qA(A2, I2).slice(), AI.__wbindgen_export2(A2, 4 * I2, 4)), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  voxelData() {
    try {
      const g2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawshape_voxelData(g2, this.__wbg_ptr);
      var A2 = dA().getInt32(g2 + 0, true), I2 = dA().getInt32(g2 + 4, true);
      let C2;
      return 0 !== A2 && (C2 = HA(A2, I2).slice(), AI.__wbindgen_export2(A2, 4 * I2, 4)), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  voxelSize() {
    const A2 = AI.rawshape_voxelSize(this.__wbg_ptr);
    return 0 === A2 ? void 0 : O.__wrap(A2);
  }
  static voxelsFromPoints(A2, I2) {
    YA(A2, O);
    const g2 = zA(I2, AI.__wbindgen_export3), C2 = II, Q2 = AI.rawshape_voxelsFromPoints(A2.__wbg_ptr, g2, C2);
    return _t.__wrap(Q2);
  }
  static voxels(A2, I2) {
    YA(A2, O);
    const g2 = mA(I2, AI.__wbindgen_export3), C2 = II, Q2 = AI.rawshape_voxels(A2.__wbg_ptr, g2, C2);
    return _t.__wrap(Q2);
  }
};
Symbol.dispose && (t.prototype[Symbol.dispose] = t.prototype.free);
var l = class _l {
  static __wrap(A2) {
    const I2 = Object.create(_l.prototype);
    return I2.__wbg_ptr = A2, FA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, FA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawshapecasthit_free(A2, 0);
  }
  getComponents(A2) {
    try {
      AI.rawshapecasthit_getComponents(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
};
Symbol.dispose && (l.prototype[Symbol.dispose] = l.prototype.free);
var r = class _r {
  static __wrap(A2) {
    const I2 = Object.create(_r.prototype);
    return I2.__wbg_ptr = A2, KA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, KA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawshapecontact_free(A2, 0);
  }
  getComponents(A2) {
    try {
      AI.rawshapecontact_getComponents(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
};
Symbol.dispose && (r.prototype[Symbol.dispose] = r.prototype.free);
var d = Object.freeze({ Ball: 0, 0: "Ball", Cuboid: 1, 1: "Cuboid", Capsule: 2, 2: "Capsule", Segment: 3, 3: "Segment", Polyline: 4, 4: "Polyline", Triangle: 5, 5: "Triangle", TriMesh: 6, 6: "TriMesh", HeightField: 7, 7: "HeightField", Compound: 8, 8: "Compound", ConvexPolygon: 9, 9: "ConvexPolygon", RoundCuboid: 10, 10: "RoundCuboid", RoundTriangle: 11, 11: "RoundTriangle", RoundConvexPolygon: 12, 12: "RoundConvexPolygon", HalfSpace: 13, 13: "HalfSpace", Voxels: 14, 14: "Voxels" });
var e = class _e {
  static __wrap(A2) {
    const I2 = Object.create(_e.prototype);
    return I2.__wbg_ptr = A2, sA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, sA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawsoftbodybuilder_free(A2, 0);
  }
  addEdges(A2) {
    const I2 = mA(A2, AI.__wbindgen_export3), g2 = II;
    AI.rawsoftbodybuilder_addEdges(this.__wbg_ptr, I2, g2);
  }
  append(A2) {
    YA(A2, _e), AI.rawsoftbodybuilder_append(this.__wbg_ptr, A2.__wbg_ptr);
  }
  cellEdges() {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodybuilder_cellEdges(C2, this.__wbg_ptr);
      var A2 = dA().getInt32(C2 + 0, true), I2 = dA().getInt32(C2 + 4, true), g2 = tA(A2, I2).slice();
      return AI.__wbindgen_export2(A2, 4 * I2, 4), g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  static disk(A2, I2, g2) {
    YA(A2, O);
    const C2 = AI.rawsoftbodybuilder_disk(A2.__wbg_ptr, I2, g2);
    return _e.__wrap(C2);
  }
  static grid(A2, I2, g2, C2) {
    YA(A2, O), YA(I2, O);
    const Q2 = AI.rawsoftbodybuilder_grid(A2.__wbg_ptr, I2.__wbg_ptr, g2, C2);
    return _e.__wrap(Q2);
  }
  material() {
    const A2 = AI.rawsoftbodybuilder_material(this.__wbg_ptr);
    return p.__wrap(A2);
  }
  constructor(A2) {
    const I2 = zA(A2, AI.__wbindgen_export3), g2 = II, C2 = AI.rawsoftbodybuilder_new(I2, g2);
    return this.__wbg_ptr = C2, sA.register(this, this.__wbg_ptr, this), this;
  }
  numParticles() {
    return AI.rawsoftbodybuilder_numParticles(this.__wbg_ptr) >>> 0;
  }
  particlePositions() {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodybuilder_particlePositions(C2, this.__wbg_ptr);
      var A2 = dA().getInt32(C2 + 0, true), I2 = dA().getInt32(C2 + 4, true), g2 = qA(A2, I2).slice();
      return AI.__wbindgen_export2(A2, 4 * I2, 4), g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  static polygon(A2) {
    const I2 = zA(A2, AI.__wbindgen_export3), g2 = II, C2 = AI.rawsoftbodybuilder_polygon(I2, g2);
    return _e.__wrap(C2);
  }
  static polyline(A2, I2) {
    const g2 = zA(A2, AI.__wbindgen_export3), C2 = II, Q2 = mA(I2, AI.__wbindgen_export3), B2 = II, E2 = AI.rawsoftbodybuilder_polyline(g2, C2, Q2, B2);
    return 0 === E2 ? void 0 : _e.__wrap(E2);
  }
  static rope(A2, I2, g2) {
    YA(A2, O), YA(I2, O);
    const C2 = AI.rawsoftbodybuilder_rope(A2.__wbg_ptr, I2.__wbg_ptr, g2);
    return _e.__wrap(C2);
  }
  setAdditionalPgsIterations(A2) {
    AI.rawsoftbodybuilder_setAdditionalPgsIterations(this.__wbg_ptr, A2);
  }
  setAdditionalSolverIterations(A2) {
    AI.rawsoftbodybuilder_setAdditionalSolverIterations(this.__wbg_ptr, A2);
  }
  setBendEdges(A2) {
    const I2 = mA(A2, AI.__wbindgen_export3), g2 = II;
    AI.rawsoftbodybuilder_setBendEdges(this.__wbg_ptr, I2, g2);
  }
  setCanSleep(A2) {
    AI.rawsoftbodybuilder_setCanSleep(this.__wbg_ptr, A2);
  }
  setCellModel(A2) {
    AI.rawsoftbodybuilder_setCellModel(this.__wbg_ptr, A2);
  }
  setCells(A2) {
    const I2 = mA(A2, AI.__wbindgen_export3), g2 = II;
    AI.rawsoftbodybuilder_setCells(this.__wbg_ptr, I2, g2);
  }
  setDominanceGroup(A2) {
    AI.rawsoftbodybuilder_setDominanceGroup(this.__wbg_ptr, A2);
  }
  setEdgeSoftness(A2, I2, g2) {
    const C2 = mA(A2, AI.__wbindgen_export3), Q2 = II, B2 = zA(I2, AI.__wbindgen_export3), E2 = II, i2 = zA(g2, AI.__wbindgen_export3), D2 = II;
    AI.rawsoftbodybuilder_setEdgeSoftness(this.__wbg_ptr, C2, Q2, B2, E2, i2, D2);
  }
  setEdgeTearResistance(A2, I2) {
    const g2 = mA(A2, AI.__wbindgen_export3), C2 = II, Q2 = zA(I2, AI.__wbindgen_export3), B2 = II;
    AI.rawsoftbodybuilder_setEdgeTearResistance(this.__wbg_ptr, g2, C2, Q2, B2);
  }
  setEdges(A2) {
    const I2 = mA(A2, AI.__wbindgen_export3), g2 = II;
    AI.rawsoftbodybuilder_setEdges(this.__wbg_ptr, I2, g2);
  }
  setGravityScale(A2) {
    AI.rawsoftbodybuilder_setGravityScale(this.__wbg_ptr, A2);
  }
  setLinearDamping(A2) {
    AI.rawsoftbodybuilder_setLinearDamping(this.__wbg_ptr, A2);
  }
  setMass(A2) {
    AI.rawsoftbodybuilder_setMass(this.__wbg_ptr, A2);
  }
  setMasses(A2) {
    const I2 = zA(A2, AI.__wbindgen_export3), g2 = II;
    AI.rawsoftbodybuilder_setMasses(this.__wbg_ptr, I2, g2);
  }
  setMaterial(A2) {
    YA(A2, p), AI.rawsoftbodybuilder_setMaterial(this.__wbg_ptr, A2.__wbg_ptr);
  }
  setNoSurfaceCollider() {
    AI.rawsoftbodybuilder_setNoSurfaceCollider(this.__wbg_ptr);
  }
  setOriented(A2) {
    AI.rawsoftbodybuilder_setOriented(this.__wbg_ptr, A2);
  }
  setParticleMass(A2) {
    AI.rawsoftbodybuilder_setParticleMass(this.__wbg_ptr, A2);
  }
  setParticleRadius(A2) {
    AI.rawsoftbodybuilder_setParticleRadius(this.__wbg_ptr, A2);
  }
  setPinnedParticles(A2) {
    const I2 = mA(A2, AI.__wbindgen_export3), g2 = II;
    AI.rawsoftbodybuilder_setPinnedParticles(this.__wbg_ptr, I2, g2);
  }
  setPositions(A2) {
    const I2 = zA(A2, AI.__wbindgen_export3), g2 = II;
    AI.rawsoftbodybuilder_setPositions(this.__wbg_ptr, I2, g2);
  }
  setSelfContacts(A2) {
    AI.rawsoftbodybuilder_setSelfContacts(this.__wbg_ptr, A2);
  }
  setShapeMatching(A2) {
    AI.rawsoftbodybuilder_setShapeMatching(this.__wbg_ptr, A2);
  }
  setSkinCollision(A2) {
    AI.rawsoftbodybuilder_setSkinCollision(this.__wbg_ptr, A2);
  }
  setSkin(A2, I2) {
    const g2 = zA(A2, AI.__wbindgen_export3), C2 = II, Q2 = mA(I2, AI.__wbindgen_export3), B2 = II;
    AI.rawsoftbodybuilder_setSkin(this.__wbg_ptr, g2, C2, Q2, B2);
  }
  setSoftness(A2, I2) {
    AI.rawsoftbodybuilder_setSoftness(this.__wbg_ptr, A2, I2);
  }
  setSolver(A2) {
    AI.rawsoftbodybuilder_setSolver(this.__wbg_ptr, A2);
  }
  setSurfaceCollider(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2) {
    AI.rawsoftbodybuilder_setSurfaceCollider(this.__wbg_ptr, A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2);
  }
  setSurface(A2) {
    const I2 = mA(A2, AI.__wbindgen_export3), g2 = II;
    AI.rawsoftbodybuilder_setSurface(this.__wbg_ptr, I2, g2);
  }
  setTensionOnly() {
    AI.rawsoftbodybuilder_setTensionOnly(this.__wbg_ptr);
  }
  setVolumeFactor(A2) {
    AI.rawsoftbodybuilder_setVolumeFactor(this.__wbg_ptr, A2);
  }
  setVolumePreservation(A2) {
    AI.rawsoftbodybuilder_setVolumePreservation(this.__wbg_ptr, A2);
  }
  surfaceEdges() {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodybuilder_surfaceEdges(C2, this.__wbg_ptr);
      var A2 = dA().getInt32(C2 + 0, true), I2 = dA().getInt32(C2 + 4, true), g2 = tA(A2, I2).slice();
      return AI.__wbindgen_export2(A2, 4 * I2, 4), g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  translated(A2) {
    YA(A2, O), AI.rawsoftbodybuilder_translated(this.__wbg_ptr, A2.__wbg_ptr);
  }
  static volumetric(A2, I2, g2, C2) {
    const Q2 = zA(A2, AI.__wbindgen_export3), B2 = II, E2 = mA(I2, AI.__wbindgen_export3), i2 = II, D2 = AI.rawsoftbodybuilder_volumetric(Q2, B2, E2, i2, g2, C2);
    return 0 === D2 ? void 0 : _e.__wrap(D2);
  }
};
Symbol.dispose && (e.prototype[Symbol.dispose] = e.prototype.free), Object.freeze({ Volume: 0, 0: "Volume", Corotational: 1, 1: "Corotational", NeoHookean: 2, 2: "NeoHookean" });
var p = class _p {
  static __wrap(A2) {
    const I2 = Object.create(_p.prototype);
    return I2.__wbg_ptr = A2, MA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, MA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawsoftbodymaterial_free(A2, 0);
  }
  get bendDampingRatio() {
    return AI.rawsoftbodymaterial_bendDampingRatio(this.__wbg_ptr);
  }
  get bendFrequency() {
    return AI.rawsoftbodymaterial_bendFrequency(this.__wbg_ptr);
  }
  get deformationDamping() {
    return AI.rawsoftbodymaterial_deformationDamping(this.__wbg_ptr);
  }
  get edgeDampingRatio() {
    return AI.rawsoftbodymaterial_edgeDampingRatio(this.__wbg_ptr);
  }
  get edgeFrequency() {
    return AI.rawsoftbodymaterial_edgeFrequency(this.__wbg_ptr);
  }
  get edgePlasticCreep() {
    return AI.rawsoftbodymaterial_edgePlasticCreep(this.__wbg_ptr);
  }
  get edgePlasticFlow() {
    return AI.rawsoftbodymaterial_edgePlasticFlow(this.__wbg_ptr);
  }
  get edgePlasticMax() {
    return AI.rawsoftbodymaterial_edgePlasticMax(this.__wbg_ptr);
  }
  get edgePlasticYield() {
    return AI.rawsoftbodymaterial_edgePlasticYield(this.__wbg_ptr);
  }
  get elasticDampingRatio() {
    return AI.rawsoftbodymaterial_elasticDampingRatio(this.__wbg_ptr);
  }
  get interiorStrength() {
    return AI.rawsoftbodymaterial_interiorStrength(this.__wbg_ptr);
  }
  get maxTearsPerStep() {
    return AI.rawsoftbodymaterial_maxTearsPerStep(this.__wbg_ptr) >>> 0;
  }
  get minPiece() {
    const A2 = AI.rawsoftbodymaterial_minPiece(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  constructor() {
    const A2 = AI.rawsoftbodymaterial_new();
    return this.__wbg_ptr = A2, MA.register(this, this.__wbg_ptr, this), this;
  }
  get plasticCreep() {
    return AI.rawsoftbodymaterial_plasticCreep(this.__wbg_ptr);
  }
  get plasticMax() {
    return AI.rawsoftbodymaterial_plasticMax(this.__wbg_ptr);
  }
  get plasticYield() {
    return AI.rawsoftbodymaterial_plasticYield(this.__wbg_ptr);
  }
  get poissonRatio() {
    return AI.rawsoftbodymaterial_poissonRatio(this.__wbg_ptr);
  }
  set bendDampingRatio(A2) {
    AI.rawsoftbodymaterial_set_bendDampingRatio(this.__wbg_ptr, A2);
  }
  set bendFrequency(A2) {
    AI.rawsoftbodymaterial_set_bendFrequency(this.__wbg_ptr, A2);
  }
  set deformationDamping(A2) {
    AI.rawsoftbodymaterial_set_deformationDamping(this.__wbg_ptr, A2);
  }
  set edgeDampingRatio(A2) {
    AI.rawsoftbodymaterial_set_edgeDampingRatio(this.__wbg_ptr, A2);
  }
  set edgeFrequency(A2) {
    AI.rawsoftbodymaterial_set_edgeFrequency(this.__wbg_ptr, A2);
  }
  set edgePlasticCreep(A2) {
    AI.rawsoftbodymaterial_set_edgePlasticCreep(this.__wbg_ptr, A2);
  }
  set edgePlasticFlow(A2) {
    AI.rawsoftbodymaterial_set_edgePlasticFlow(this.__wbg_ptr, A2);
  }
  set edgePlasticMax(A2) {
    AI.rawsoftbodymaterial_set_edgePlasticMax(this.__wbg_ptr, A2);
  }
  set edgePlasticYield(A2) {
    AI.rawsoftbodymaterial_set_edgePlasticYield(this.__wbg_ptr, A2);
  }
  set elasticDampingRatio(A2) {
    AI.rawsoftbodymaterial_set_elasticDampingRatio(this.__wbg_ptr, A2);
  }
  set interiorStrength(A2) {
    AI.rawsoftbodymaterial_set_interiorStrength(this.__wbg_ptr, A2);
  }
  set maxTearsPerStep(A2) {
    AI.rawsoftbodymaterial_set_maxTearsPerStep(this.__wbg_ptr, A2);
  }
  set minPiece(A2) {
    AI.rawsoftbodymaterial_set_minPiece(this.__wbg_ptr, jA(A2) ? Number.MAX_SAFE_INTEGER : A2 >>> 0);
  }
  set plasticCreep(A2) {
    AI.rawsoftbodymaterial_set_plasticCreep(this.__wbg_ptr, A2);
  }
  set plasticMax(A2) {
    AI.rawsoftbodymaterial_set_plasticMax(this.__wbg_ptr, A2);
  }
  set plasticYield(A2) {
    AI.rawsoftbodymaterial_set_plasticYield(this.__wbg_ptr, A2);
  }
  set poissonRatio(A2) {
    AI.rawsoftbodymaterial_set_poissonRatio(this.__wbg_ptr, A2);
  }
  set shapeMatchingDampingRatio(A2) {
    AI.rawsoftbodymaterial_set_shapeMatchingDampingRatio(this.__wbg_ptr, A2);
  }
  set shapeMatchingFrequency(A2) {
    AI.rawsoftbodymaterial_set_shapeMatchingFrequency(this.__wbg_ptr, A2);
  }
  set tearForce(A2) {
    AI.rawsoftbodymaterial_set_tearForce(this.__wbg_ptr, jA(A2) ? Number.MAX_SAFE_INTEGER : Math.fround(A2));
  }
  set tearSmoothing(A2) {
    AI.rawsoftbodymaterial_set_tearSmoothing(this.__wbg_ptr, A2);
  }
  set tearStrain(A2) {
    AI.rawsoftbodymaterial_set_tearStrain(this.__wbg_ptr, jA(A2) ? Number.MAX_SAFE_INTEGER : Math.fround(A2));
  }
  set volumeDampingRatio(A2) {
    AI.rawsoftbodymaterial_set_volumeDampingRatio(this.__wbg_ptr, A2);
  }
  set volumeFrequency(A2) {
    AI.rawsoftbodymaterial_set_volumeFrequency(this.__wbg_ptr, A2);
  }
  set youngModulus(A2) {
    AI.rawsoftbodymaterial_set_youngModulus(this.__wbg_ptr, A2);
  }
  get shapeMatchingDampingRatio() {
    return AI.rawsoftbodymaterial_shapeMatchingDampingRatio(this.__wbg_ptr);
  }
  get shapeMatchingFrequency() {
    return AI.rawsoftbodymaterial_shapeMatchingFrequency(this.__wbg_ptr);
  }
  get tearForce() {
    const A2 = AI.rawsoftbodymaterial_tearForce(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  get tearSmoothing() {
    return AI.rawsoftbodymaterial_tearSmoothing(this.__wbg_ptr);
  }
  get tearStrain() {
    const A2 = AI.rawsoftbodymaterial_tearStrain(this.__wbg_ptr);
    return A2 === Number.MAX_SAFE_INTEGER ? void 0 : A2;
  }
  tears() {
    return 0 !== AI.rawsoftbodymaterial_tears(this.__wbg_ptr);
  }
  static uniform(A2, I2) {
    const g2 = AI.rawsoftbodymaterial_uniform(A2, I2);
    return _p.__wrap(g2);
  }
  get volumeDampingRatio() {
    return AI.rawsoftbodymaterial_volumeDampingRatio(this.__wbg_ptr);
  }
  get volumeFrequency() {
    return AI.rawsoftbodymaterial_volumeFrequency(this.__wbg_ptr);
  }
  get youngModulus() {
    return AI.rawsoftbodymaterial_youngModulus(this.__wbg_ptr);
  }
};
Symbol.dispose && (p.prototype[Symbol.dispose] = p.prototype.free);
var n = class _n {
  static __wrap(A2) {
    const I2 = Object.create(_n.prototype);
    return I2.__wbg_ptr = A2, UA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, UA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawsoftbodyset_free(A2, 0);
  }
  addCluster(A2, I2, g2, Q2) {
    const B2 = mA(I2, AI.__wbindgen_export3), E2 = II;
    YA(g2, L), YA(Q2, C);
    const i2 = AI.rawsoftbodyset_addCluster(this.__wbg_ptr, A2, B2, E2, g2.__wbg_ptr, Q2.__wbg_ptr);
    return i2 === Number.MAX_SAFE_INTEGER ? void 0 : i2;
  }
  contains(A2) {
    return 0 !== AI.rawsoftbodyset_contains(this.__wbg_ptr, A2);
  }
  cut(A2, I2, g2, Q2, B2, E2, i2) {
    const D2 = zA(I2, AI.__wbindgen_export3), o2 = II;
    YA(g2, G), YA(Q2, L), YA(B2, C), YA(E2, h), YA(i2, s);
    const w2 = AI.rawsoftbodyset_cut(this.__wbg_ptr, A2, D2, o2, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2.__wbg_ptr);
    return 0 === w2 ? void 0 : T.__wrap(w2);
  }
  forEachSoftBodyHandle(A2) {
    try {
      AI.rawsoftbodyset_forEachSoftBodyHandle(this.__wbg_ptr, LA(A2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  insert(A2, I2, g2) {
    YA(A2, e), YA(I2, L), YA(g2, C);
    return AI.rawsoftbodyset_insert(this.__wbg_ptr, A2.__wbg_ptr, I2.__wbg_ptr, g2.__wbg_ptr);
  }
  len() {
    return AI.rawsoftbodyset_len(this.__wbg_ptr) >>> 0;
  }
  constructor() {
    const A2 = AI.rawsoftbodyset_new();
    return this.__wbg_ptr = A2, UA.register(this, this.__wbg_ptr, this), this;
  }
  removeCluster(A2, I2, g2, Q2, B2, E2, i2) {
    YA(g2, G), YA(Q2, L), YA(B2, C), YA(E2, h), YA(i2, s);
    return 0 !== AI.rawsoftbodyset_removeCluster(this.__wbg_ptr, A2, I2, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2.__wbg_ptr);
  }
  remove(A2, I2, g2, Q2, B2, E2) {
    YA(I2, G), YA(g2, L), YA(Q2, C), YA(B2, h), YA(E2, s), AI.rawsoftbodyset_remove(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr);
  }
  sbAddForce(A2, I2, g2) {
    YA(I2, O), AI.rawsoftbodyset_sbAddForce(this.__wbg_ptr, A2, I2.__wbg_ptr, g2);
  }
  sbAddParticleForce(A2, I2, g2, C2) {
    YA(g2, O), AI.rawsoftbodyset_sbAddParticleForce(this.__wbg_ptr, A2, I2, g2.__wbg_ptr, C2);
  }
  sbApplyImpulseAtPoint(A2, I2, g2, C2, Q2) {
    YA(I2, O), YA(g2, O), AI.rawsoftbodyset_sbApplyImpulseAtPoint(this.__wbg_ptr, A2, I2.__wbg_ptr, g2.__wbg_ptr, C2, Q2);
  }
  sbApplyImpulse(A2, I2, g2) {
    YA(I2, O), AI.rawsoftbodyset_sbApplyImpulse(this.__wbg_ptr, A2, I2.__wbg_ptr, g2);
  }
  sbApplyParticleImpulse(A2, I2, g2, C2) {
    YA(g2, O), AI.rawsoftbodyset_sbApplyParticleImpulse(this.__wbg_ptr, A2, I2, g2.__wbg_ptr, C2);
  }
  sbApplyRadialImpulse(A2, I2, g2, C2, Q2) {
    YA(I2, O), AI.rawsoftbodyset_sbApplyRadialImpulse(this.__wbg_ptr, A2, I2.__wbg_ptr, g2, C2, Q2);
  }
  sbAttachParticle(A2, I2, g2, C2) {
    YA(C2, L), AI.rawsoftbodyset_sbAttachParticle(this.__wbg_ptr, A2, I2, g2, C2.__wbg_ptr);
  }
  sbAttachmentBody(A2, I2) {
    return AI.rawsoftbodyset_sbAttachmentBody(this.__wbg_ptr, A2, I2);
  }
  sbAttachmentParticle(A2, I2) {
    return AI.rawsoftbodyset_sbAttachmentParticle(this.__wbg_ptr, A2, I2) >>> 0;
  }
  sbBoundary(A2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbBoundary(Q2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(Q2 + 0, true), g2 = dA().getInt32(Q2 + 4, true), C2 = tA(I2, g2).slice();
      return AI.__wbindgen_export2(I2, 4 * g2, 4), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbCellModel(A2) {
    return AI.rawsoftbodyset_sbCellModel(this.__wbg_ptr, A2);
  }
  sbCellRestVolume(A2, I2) {
    return AI.rawsoftbodyset_sbCellRestVolume(this.__wbg_ptr, A2, I2);
  }
  sbCellStiffnessScale(A2, I2) {
    return AI.rawsoftbodyset_sbCellStiffnessScale(this.__wbg_ptr, A2, I2);
  }
  sbCellStress(A2, I2) {
    return AI.rawsoftbodyset_sbCellStress(this.__wbg_ptr, A2, I2);
  }
  sbCellTearResistance(A2, I2) {
    return AI.rawsoftbodyset_sbCellTearResistance(this.__wbg_ptr, A2, I2);
  }
  sbCells(A2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbCells(Q2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(Q2 + 0, true), g2 = dA().getInt32(Q2 + 4, true), C2 = tA(I2, g2).slice();
      return AI.__wbindgen_export2(I2, 4 * g2, 4), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbCenterOfMass(A2, I2) {
    try {
      AI.rawsoftbodyset_sbCenterOfMass(this.__wbg_ptr, A2, LA(I2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  sbClusterParticles(A2, I2) {
    try {
      const B2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbClusterParticles(B2, this.__wbg_ptr, A2, I2);
      var g2 = dA().getInt32(B2 + 0, true), C2 = dA().getInt32(B2 + 4, true), Q2 = tA(g2, C2).slice();
      return AI.__wbindgen_export2(g2, 4 * C2, 4), Q2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbClusterProxy(A2, I2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbClusterProxy(Q2, this.__wbg_ptr, A2, I2);
      var g2 = dA().getInt32(Q2 + 0, true), C2 = dA().getFloat64(Q2 + 8, true);
      return 0 === g2 ? void 0 : C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbClusterShapeMatchingEnabled(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbClusterShapeMatchingEnabled(this.__wbg_ptr, A2, I2);
  }
  sbDetachParticle(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbDetachParticle(this.__wbg_ptr, A2, I2);
  }
  sbEdgeImpulse(A2, I2) {
    return AI.rawsoftbodyset_sbEdgeImpulse(this.__wbg_ptr, A2, I2);
  }
  sbEdgeIsBend(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbEdgeIsBend(this.__wbg_ptr, A2, I2);
  }
  sbEdgePlasticStrain(A2, I2) {
    return AI.rawsoftbodyset_sbEdgePlasticStrain(this.__wbg_ptr, A2, I2);
  }
  sbEdgeRestLength(A2, I2) {
    return AI.rawsoftbodyset_sbEdgeRestLength(this.__wbg_ptr, A2, I2);
  }
  sbEdgeStress(A2, I2) {
    return AI.rawsoftbodyset_sbEdgeStress(this.__wbg_ptr, A2, I2);
  }
  sbEdgeTearResistance(A2, I2) {
    return AI.rawsoftbodyset_sbEdgeTearResistance(this.__wbg_ptr, A2, I2);
  }
  sbEdges(A2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbEdges(Q2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(Q2 + 0, true), g2 = dA().getInt32(Q2 + 4, true), C2 = tA(I2, g2).slice();
      return AI.__wbindgen_export2(I2, 4 * g2, 4), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbEnableClusterShapeMatching(A2, I2, g2) {
    AI.rawsoftbodyset_sbEnableClusterShapeMatching(this.__wbg_ptr, A2, I2, g2);
  }
  sbEnableVolumePreservation(A2, I2) {
    AI.rawsoftbodyset_sbEnableVolumePreservation(this.__wbg_ptr, A2, I2);
  }
  sbGravityScale(A2) {
    return AI.rawsoftbodyset_sbGravityScale(this.__wbg_ptr, A2);
  }
  sbHasPendingTears(A2) {
    return 0 !== AI.rawsoftbodyset_sbHasPendingTears(this.__wbg_ptr, A2);
  }
  sbIsClusterLive(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbIsClusterLive(this.__wbg_ptr, A2, I2);
  }
  sbIsEnabled(A2) {
    return 0 !== AI.rawsoftbodyset_sbIsEnabled(this.__wbg_ptr, A2);
  }
  sbIsParticleDamaged(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbIsParticleDamaged(this.__wbg_ptr, A2, I2);
  }
  sbIsParticleOnSurface(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbIsParticleOnSurface(this.__wbg_ptr, A2, I2);
  }
  sbIsParticlePinned(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbIsParticlePinned(this.__wbg_ptr, A2, I2);
  }
  sbIsSleeping(A2) {
    return 0 !== AI.rawsoftbodyset_sbIsSleeping(this.__wbg_ptr, A2);
  }
  sbLinearDamping(A2) {
    return AI.rawsoftbodyset_sbLinearDamping(this.__wbg_ptr, A2);
  }
  sbMass(A2) {
    return AI.rawsoftbodyset_sbMass(this.__wbg_ptr, A2);
  }
  sbMaterial(A2) {
    const I2 = AI.rawsoftbodyset_sbMaterial(this.__wbg_ptr, A2);
    return p.__wrap(I2);
  }
  sbMeshCluster(A2, I2) {
    const g2 = AI.rawsoftbodyset_sbMeshCluster(this.__wbg_ptr, A2, I2);
    return g2 === Number.MAX_SAFE_INTEGER ? void 0 : g2;
  }
  sbMeshCollider(A2, I2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbMeshCollider(Q2, this.__wbg_ptr, A2, I2);
      var g2 = dA().getInt32(Q2 + 0, true), C2 = dA().getFloat64(Q2 + 8, true);
      return 0 === g2 ? void 0 : C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbMeshCollisionEnabled(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbMeshCollisionEnabled(this.__wbg_ptr, A2, I2);
  }
  sbMeshIndices(A2, I2) {
    try {
      const B2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbMeshIndices(B2, this.__wbg_ptr, A2, I2);
      var g2 = dA().getInt32(B2 + 0, true), C2 = dA().getInt32(B2 + 4, true), Q2 = tA(g2, C2).slice();
      return AI.__wbindgen_export2(g2, 4 * C2, 4), Q2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbMeshIsOriented(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbMeshIsOriented(this.__wbg_ptr, A2, I2);
  }
  sbMeshIsSkinned(A2, I2) {
    return 0 !== AI.rawsoftbodyset_sbMeshIsSkinned(this.__wbg_ptr, A2, I2);
  }
  sbMeshOfCollider(A2, I2) {
    const g2 = AI.rawsoftbodyset_sbMeshOfCollider(this.__wbg_ptr, A2, I2);
    return g2 === Number.MAX_SAFE_INTEGER ? void 0 : g2;
  }
  sbMeshVertices(A2, I2) {
    try {
      const B2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbMeshVertices(B2, this.__wbg_ptr, A2, I2);
      var g2 = dA().getInt32(B2 + 0, true), C2 = dA().getInt32(B2 + 4, true), Q2 = qA(g2, C2).slice();
      return AI.__wbindgen_export2(g2, 4 * C2, 4), Q2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbNumAttachments(A2) {
    return AI.rawsoftbodyset_sbNumAttachments(this.__wbg_ptr, A2) >>> 0;
  }
  sbNumCells(A2) {
    return AI.rawsoftbodyset_sbNumCells(this.__wbg_ptr, A2) >>> 0;
  }
  sbNumClusters(A2) {
    return AI.rawsoftbodyset_sbNumClusters(this.__wbg_ptr, A2) >>> 0;
  }
  sbNumEdges(A2) {
    return AI.rawsoftbodyset_sbNumEdges(this.__wbg_ptr, A2) >>> 0;
  }
  sbNumMeshes(A2) {
    return AI.rawsoftbodyset_sbNumMeshes(this.__wbg_ptr, A2) >>> 0;
  }
  sbNumParticles(A2) {
    return AI.rawsoftbodyset_sbNumParticles(this.__wbg_ptr, A2) >>> 0;
  }
  sbOrigin(A2) {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbOrigin(C2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(C2 + 0, true), g2 = dA().getFloat64(C2 + 8, true);
      return 0 === I2 ? void 0 : g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbParticleMass(A2, I2) {
    return AI.rawsoftbodyset_sbParticleMass(this.__wbg_ptr, A2, I2);
  }
  sbParticlePosition(A2, I2, g2) {
    try {
      AI.rawsoftbodyset_sbParticlePosition(this.__wbg_ptr, A2, I2, LA(g2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  sbParticlePositions(A2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbParticlePositions(Q2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(Q2 + 0, true), g2 = dA().getInt32(Q2 + 4, true), C2 = qA(I2, g2).slice();
      return AI.__wbindgen_export2(I2, 4 * g2, 4), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbParticleRadius(A2) {
    return AI.rawsoftbodyset_sbParticleRadius(this.__wbg_ptr, A2);
  }
  sbParticleRestPosition(A2, I2, g2) {
    try {
      AI.rawsoftbodyset_sbParticleRestPosition(this.__wbg_ptr, A2, I2, LA(g2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  sbParticleVelocities(A2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbParticleVelocities(Q2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(Q2 + 0, true), g2 = dA().getInt32(Q2 + 4, true), C2 = qA(I2, g2).slice();
      return AI.__wbindgen_export2(I2, 4 * g2, 4), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbParticleVelocity(A2, I2, g2) {
    try {
      AI.rawsoftbodyset_sbParticleVelocity(this.__wbg_ptr, A2, I2, LA(g2));
    } finally {
      XA[uA++] = void 0;
    }
  }
  sbPieces(A2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodyset_sbPieces(Q2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(Q2 + 0, true), g2 = dA().getInt32(Q2 + 4, true), C2 = (function(A3, I3) {
        return A3 >>>= 0, (function() {
          null !== nA && 0 !== nA.byteLength || (nA = new Float64Array(AI.memory.buffer));
          return nA;
        })().subarray(A3 / 8, A3 / 8 + I3);
      })(I2, g2).slice();
      return AI.__wbindgen_export2(I2, 8 * g2, 8), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  sbResetForces(A2, I2) {
    AI.rawsoftbodyset_sbResetForces(this.__wbg_ptr, A2, I2);
  }
  sbResetPlasticity(A2) {
    AI.rawsoftbodyset_sbResetPlasticity(this.__wbg_ptr, A2);
  }
  sbRestVolume(A2) {
    return AI.rawsoftbodyset_sbRestVolume(this.__wbg_ptr, A2);
  }
  sbRootBody(A2) {
    return AI.rawsoftbodyset_sbRootBody(this.__wbg_ptr, A2);
  }
  sbSetAdditionalPgsIterations(A2, I2) {
    AI.rawsoftbodyset_sbSetAdditionalPgsIterations(this.__wbg_ptr, A2, I2);
  }
  sbSetClusterEdgeSoftness(A2, I2, g2, C2) {
    AI.rawsoftbodyset_sbSetClusterEdgeSoftness(this.__wbg_ptr, A2, I2, jA(g2) ? Number.MAX_SAFE_INTEGER : Math.fround(g2), jA(C2) ? Number.MAX_SAFE_INTEGER : Math.fround(C2));
  }
  sbSetClusterKinematicTarget(A2, I2, g2, C2) {
    YA(g2, O), YA(C2, q), AI.rawsoftbodyset_sbSetClusterKinematicTarget(this.__wbg_ptr, A2, I2, g2.__wbg_ptr, C2.__wbg_ptr);
  }
  sbSetClusterPinned(A2, I2, g2) {
    AI.rawsoftbodyset_sbSetClusterPinned(this.__wbg_ptr, A2, I2, g2);
  }
  sbSetClusterStiffnessScale(A2, I2, g2) {
    AI.rawsoftbodyset_sbSetClusterStiffnessScale(this.__wbg_ptr, A2, I2, g2);
  }
  sbSetClusterTearResistance(A2, I2, g2) {
    AI.rawsoftbodyset_sbSetClusterTearResistance(this.__wbg_ptr, A2, I2, g2);
  }
  sbSetEnabled(A2, I2) {
    AI.rawsoftbodyset_sbSetEnabled(this.__wbg_ptr, A2, I2);
  }
  sbSetMaterial(A2, I2) {
    YA(I2, p), AI.rawsoftbodyset_sbSetMaterial(this.__wbg_ptr, A2, I2.__wbg_ptr);
  }
  sbSetParticleKinematicTarget(A2, I2, g2) {
    YA(g2, O), AI.rawsoftbodyset_sbSetParticleKinematicTarget(this.__wbg_ptr, A2, I2, g2.__wbg_ptr);
  }
  sbSetParticlePinned(A2, I2, g2) {
    AI.rawsoftbodyset_sbSetParticlePinned(this.__wbg_ptr, A2, I2, g2);
  }
  sbSetParticlePosition(A2, I2, g2) {
    YA(g2, O), AI.rawsoftbodyset_sbSetParticlePosition(this.__wbg_ptr, A2, I2, g2.__wbg_ptr);
  }
  sbSetParticleVelocity(A2, I2, g2) {
    YA(g2, O), AI.rawsoftbodyset_sbSetParticleVelocity(this.__wbg_ptr, A2, I2, g2.__wbg_ptr);
  }
  sbSetSolver(A2, I2) {
    AI.rawsoftbodyset_sbSetSolver(this.__wbg_ptr, A2, I2);
  }
  sbSetUserData(A2, I2) {
    AI.rawsoftbodyset_sbSetUserData(this.__wbg_ptr, A2, I2);
  }
  sbSetVolumeFactor(A2, I2) {
    AI.rawsoftbodyset_sbSetVolumeFactor(this.__wbg_ptr, A2, I2);
  }
  sbSolver(A2) {
    return AI.rawsoftbodyset_sbSolver(this.__wbg_ptr, A2);
  }
  sbTearCell(A2, I2) {
    AI.rawsoftbodyset_sbTearCell(this.__wbg_ptr, A2, I2);
  }
  sbTearEdge(A2, I2) {
    AI.rawsoftbodyset_sbTearEdge(this.__wbg_ptr, A2, I2);
  }
  sbTopologyVersion(A2) {
    return AI.rawsoftbodyset_sbTopologyVersion(this.__wbg_ptr, A2) >>> 0;
  }
  sbUserData(A2) {
    return AI.rawsoftbodyset_sbUserData(this.__wbg_ptr, A2);
  }
  sbVolumeFactor(A2) {
    return AI.rawsoftbodyset_sbVolumeFactor(this.__wbg_ptr, A2);
  }
  sbVolumePreservationEnabled(A2) {
    return 0 !== AI.rawsoftbodyset_sbVolumePreservationEnabled(this.__wbg_ptr, A2);
  }
  sbVolume(A2) {
    return AI.rawsoftbodyset_sbVolume(this.__wbg_ptr, A2);
  }
  sbWakeUp(A2) {
    AI.rawsoftbodyset_sbWakeUp(this.__wbg_ptr, A2);
  }
  tear(A2, I2, g2, Q2, B2, E2, i2, D2) {
    const o2 = mA(I2, AI.__wbindgen_export3), w2 = II, S2 = mA(g2, AI.__wbindgen_export3), y2 = II;
    YA(Q2, G), YA(B2, L), YA(E2, C), YA(i2, h), YA(D2, s);
    const N2 = AI.rawsoftbodyset_tear(this.__wbg_ptr, A2, o2, w2, S2, y2, Q2.__wbg_ptr, B2.__wbg_ptr, E2.__wbg_ptr, i2.__wbg_ptr, D2.__wbg_ptr);
    return 0 === N2 ? void 0 : T.__wrap(N2);
  }
  wakeUp(A2, I2, g2) {
    YA(I2, L), AI.rawsoftbodyset_wakeUp(this.__wbg_ptr, A2, I2.__wbg_ptr, g2);
  }
};
Symbol.dispose && (n.prototype[Symbol.dispose] = n.prototype.free), Object.freeze({ Constraints: 0, 0: "Constraints", Fem: 1, 1: "Fem" });
var T = class _T {
  static __wrap(A2) {
    const I2 = Object.create(_T.prototype);
    return I2.__wbg_ptr = A2, kA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, kA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawsoftbodytearevent_free(A2, 0);
  }
  clusterSplitCluster(A2) {
    return AI.rawsoftbodytearevent_clusterSplitCluster(this.__wbg_ptr, A2) >>> 0;
  }
  clusterSplitKeepsProxy(A2) {
    return 0 !== AI.rawsoftbodytearevent_clusterSplitKeepsProxy(this.__wbg_ptr, A2);
  }
  clusterSplitProxy(A2) {
    return AI.rawsoftbodytearevent_clusterSplitProxy(this.__wbg_ptr, A2);
  }
  clusterSplitSoftBody(A2) {
    return AI.rawsoftbodytearevent_clusterSplitSoftBody(this.__wbg_ptr, A2);
  }
  clusterSplitSource(A2) {
    return AI.rawsoftbodytearevent_clusterSplitSource(this.__wbg_ptr, A2) >>> 0;
  }
  insertedParticles() {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodytearevent_insertedParticles(C2, this.__wbg_ptr);
      var A2 = dA().getInt32(C2 + 0, true), I2 = dA().getInt32(C2 + 4, true), g2 = tA(A2, I2).slice();
      return AI.__wbindgen_export2(A2, 4 * I2, 4), g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  movedJointFrom(A2) {
    return AI.rawsoftbodytearevent_movedJointFrom(this.__wbg_ptr, A2);
  }
  movedJointTo(A2) {
    return AI.rawsoftbodytearevent_movedJointTo(this.__wbg_ptr, A2);
  }
  movedJoint(A2) {
    return AI.rawsoftbodytearevent_movedJoint(this.__wbg_ptr, A2);
  }
  numClusterSplits() {
    return AI.rawsoftbodytearevent_numClusterSplits(this.__wbg_ptr) >>> 0;
  }
  numMovedJoints() {
    return AI.rawsoftbodytearevent_numMovedJoints(this.__wbg_ptr) >>> 0;
  }
  numPieces() {
    return AI.rawsoftbodytearevent_numPieces(this.__wbg_ptr) >>> 0;
  }
  particleDestinationBody(A2) {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodytearevent_particleDestinationBody(C2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(C2 + 0, true), g2 = dA().getFloat64(C2 + 8, true);
      return 0 === I2 ? void 0 : g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  particleDestinationIndex(A2) {
    const I2 = AI.rawsoftbodytearevent_particleDestinationIndex(this.__wbg_ptr, A2);
    return I2 === Number.MAX_SAFE_INTEGER ? void 0 : I2;
  }
  pieceClusters(A2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodytearevent_pieceClusters(Q2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(Q2 + 0, true), g2 = dA().getInt32(Q2 + 4, true), C2 = tA(I2, g2).slice();
      return AI.__wbindgen_export2(I2, 4 * g2, 4), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  pieceParticles(A2) {
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodytearevent_pieceParticles(Q2, this.__wbg_ptr, A2);
      var I2 = dA().getInt32(Q2 + 0, true), g2 = dA().getInt32(Q2 + 4, true), C2 = tA(I2, g2).slice();
      return AI.__wbindgen_export2(I2, 4 * g2, 4), C2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  pieceSoftBody(A2) {
    return AI.rawsoftbodytearevent_pieceSoftBody(this.__wbg_ptr, A2);
  }
  removedEdges() {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodytearevent_removedEdges(C2, this.__wbg_ptr);
      var A2 = dA().getInt32(C2 + 0, true), I2 = dA().getInt32(C2 + 4, true), g2 = tA(A2, I2).slice();
      return AI.__wbindgen_export2(A2, 4 * I2, 4), g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  seeds() {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodytearevent_seeds(C2, this.__wbg_ptr);
      var A2 = dA().getInt32(C2 + 0, true), I2 = dA().getInt32(C2 + 4, true), g2 = tA(A2, I2).slice();
      return AI.__wbindgen_export2(A2, 4 * I2, 4), g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  softBody() {
    return AI.rawsoftbodytearevent_softBody(this.__wbg_ptr);
  }
  splitParticles() {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodytearevent_splitParticles(C2, this.__wbg_ptr);
      var A2 = dA().getInt32(C2 + 0, true), I2 = dA().getInt32(C2 + 4, true), g2 = tA(A2, I2).slice();
      return AI.__wbindgen_export2(A2, 4 * I2, 4), g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  tornCells() {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodytearevent_tornCells(C2, this.__wbg_ptr);
      var A2 = dA().getInt32(C2 + 0, true), I2 = dA().getInt32(C2 + 4, true), g2 = tA(A2, I2).slice();
      return AI.__wbindgen_export2(A2, 4 * I2, 4), g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
  tornEdges() {
    try {
      const C2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.rawsoftbodytearevent_tornEdges(C2, this.__wbg_ptr);
      var A2 = dA().getInt32(C2 + 0, true), I2 = dA().getInt32(C2 + 4, true), g2 = tA(A2, I2).slice();
      return AI.__wbindgen_export2(A2, 4 * I2, 4), g2;
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16);
    }
  }
};
Symbol.dispose && (T.prototype[Symbol.dispose] = T.prototype.free), Object.freeze({ Both: 0, 0: "Both", Compression: 1, 1: "Compression", Tension: 2, 2: "Tension" }), Object.freeze({ Direct: 0, 0: "Direct", DirectByPosition: 1, 1: "DirectByPosition", Skinned: 2, 2: "Skinned" }), Object.freeze({ Keep: 0, 0: "Keep", StandDown: 1, 1: "StandDown", AlongNormal: 2, 2: "AlongNormal" });
var x = class _x {
  static __wrap(A2) {
    const I2 = Object.create(_x.prototype);
    return I2.__wbg_ptr = A2, RA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, RA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawsoftrecoverysettings_free(A2, 0);
  }
  get authoredVelocityMargin() {
    return 0 !== AI.rawsoftrecoverysettings_authoredVelocityMargin(this.__wbg_ptr);
  }
  get crossBodyDetection() {
    return 0 !== AI.rawsoftrecoverysettings_crossBodyDetection(this.__wbg_ptr);
  }
  get crossBodyExpelGate() {
    return 0 !== AI.rawsoftrecoverysettings_crossBodyExpelGate(this.__wbg_ptr);
  }
  get crossingRepulsionGuide() {
    return 0 !== AI.rawsoftrecoverysettings_crossingRepulsionGuide(this.__wbg_ptr);
  }
  get crossingRepulsionSelfGuide() {
    return 0 !== AI.rawsoftrecoverysettings_crossingRepulsionSelfGuide(this.__wbg_ptr);
  }
  get crossingRepulsion() {
    return 0 !== AI.rawsoftrecoverysettings_crossingRepulsion(this.__wbg_ptr);
  }
  get detectionMotionGating() {
    return 0 !== AI.rawsoftrecoverysettings_detectionMotionGating(this.__wbg_ptr);
  }
  get edgeSpeculation() {
    return 0 !== AI.rawsoftrecoverysettings_edgeSpeculation(this.__wbg_ptr);
  }
  get edgeStandDown() {
    return 0 !== AI.rawsoftrecoverysettings_edgeStandDown(this.__wbg_ptr);
  }
  get invertedCellDetection() {
    return 0 !== AI.rawsoftrecoverysettings_invertedCellDetection(this.__wbg_ptr);
  }
  constructor() {
    const A2 = AI.rawsoftrecoverysettings_new();
    return this.__wbg_ptr = A2, RA.register(this, this.__wbg_ptr, this), this;
  }
  get overlapConstraintPace() {
    return AI.rawsoftrecoverysettings_overlapConstraintPace(this.__wbg_ptr);
  }
  get overlapConstraints() {
    return 0 !== AI.rawsoftrecoverysettings_overlapConstraints(this.__wbg_ptr);
  }
  get overlapEdgeStandDown() {
    return 0 !== AI.rawsoftrecoverysettings_overlapEdgeStandDown(this.__wbg_ptr);
  }
  get overlapKeptDepth() {
    return AI.rawsoftrecoverysettings_overlapKeptDepth(this.__wbg_ptr);
  }
  get overlapMultiVolume() {
    return 0 !== AI.rawsoftrecoverysettings_overlapMultiVolume(this.__wbg_ptr);
  }
  get overlapNormalPush() {
    return 0 !== AI.rawsoftrecoverysettings_overlapNormalPush(this.__wbg_ptr);
  }
  get overlapPatchConstraints() {
    return AI.rawsoftrecoverysettings_overlapPatchConstraints(this.__wbg_ptr);
  }
  get overlapPatience() {
    return AI.rawsoftrecoverysettings_overlapPatience(this.__wbg_ptr) >>> 0;
  }
  get overlapProgressMargin() {
    return AI.rawsoftrecoverysettings_overlapProgressMargin(this.__wbg_ptr);
  }
  get overlapRigid() {
    return 0 !== AI.rawsoftrecoverysettings_overlapRigid(this.__wbg_ptr);
  }
  get overlapSelfRegions() {
    return 0 !== AI.rawsoftrecoverysettings_overlapSelfRegions(this.__wbg_ptr);
  }
  get overlapSkinVolume() {
    return 0 !== AI.rawsoftrecoverysettings_overlapSkinVolume(this.__wbg_ptr);
  }
  get overlapSkipSelfTangled() {
    return 0 !== AI.rawsoftrecoverysettings_overlapSkipSelfTangled(this.__wbg_ptr);
  }
  get overlapSplit() {
    return AI.rawsoftrecoverysettings_overlapSplit(this.__wbg_ptr) >>> 0;
  }
  get recoveryPace() {
    return AI.rawsoftrecoverysettings_recoveryPace(this.__wbg_ptr);
  }
  get selfCrossingDetection() {
    return 0 !== AI.rawsoftrecoverysettings_selfCrossingDetection(this.__wbg_ptr);
  }
  get selfStandDown() {
    return 0 !== AI.rawsoftrecoverysettings_selfStandDown(this.__wbg_ptr);
  }
  set authoredVelocityMargin(A2) {
    AI.rawsoftrecoverysettings_set_authoredVelocityMargin(this.__wbg_ptr, A2);
  }
  set crossBodyDetection(A2) {
    AI.rawsoftrecoverysettings_set_crossBodyDetection(this.__wbg_ptr, A2);
  }
  set crossBodyExpelGate(A2) {
    AI.rawsoftrecoverysettings_set_crossBodyExpelGate(this.__wbg_ptr, A2);
  }
  set crossingRepulsionGuide(A2) {
    AI.rawsoftrecoverysettings_set_crossingRepulsionGuide(this.__wbg_ptr, A2);
  }
  set crossingRepulsionSelfGuide(A2) {
    AI.rawsoftrecoverysettings_set_crossingRepulsionSelfGuide(this.__wbg_ptr, A2);
  }
  set crossingRepulsion(A2) {
    AI.rawsoftrecoverysettings_set_crossingRepulsion(this.__wbg_ptr, A2);
  }
  set detectionMotionGating(A2) {
    AI.rawsoftrecoverysettings_set_detectionMotionGating(this.__wbg_ptr, A2);
  }
  set edgeSpeculation(A2) {
    AI.rawsoftrecoverysettings_set_edgeSpeculation(this.__wbg_ptr, A2);
  }
  set edgeStandDown(A2) {
    AI.rawsoftrecoverysettings_set_edgeStandDown(this.__wbg_ptr, A2);
  }
  set invertedCellDetection(A2) {
    AI.rawsoftrecoverysettings_set_invertedCellDetection(this.__wbg_ptr, A2);
  }
  set overlapConstraintPace(A2) {
    AI.rawsoftrecoverysettings_set_overlapConstraintPace(this.__wbg_ptr, A2);
  }
  set overlapConstraints(A2) {
    AI.rawsoftrecoverysettings_set_overlapConstraints(this.__wbg_ptr, A2);
  }
  set overlapEdgeStandDown(A2) {
    AI.rawsoftrecoverysettings_set_overlapEdgeStandDown(this.__wbg_ptr, A2);
  }
  set overlapKeptDepth(A2) {
    AI.rawsoftrecoverysettings_set_overlapKeptDepth(this.__wbg_ptr, A2);
  }
  set overlapMultiVolume(A2) {
    AI.rawsoftrecoverysettings_set_overlapMultiVolume(this.__wbg_ptr, A2);
  }
  set overlapNormalPush(A2) {
    AI.rawsoftrecoverysettings_set_overlapNormalPush(this.__wbg_ptr, A2);
  }
  set overlapPatchConstraints(A2) {
    AI.rawsoftrecoverysettings_set_overlapPatchConstraints(this.__wbg_ptr, A2);
  }
  set overlapPatience(A2) {
    AI.rawsoftrecoverysettings_set_overlapPatience(this.__wbg_ptr, A2);
  }
  set overlapProgressMargin(A2) {
    AI.rawsoftrecoverysettings_set_overlapProgressMargin(this.__wbg_ptr, A2);
  }
  set overlapRigid(A2) {
    AI.rawsoftrecoverysettings_set_overlapRigid(this.__wbg_ptr, A2);
  }
  set overlapSelfRegions(A2) {
    AI.rawsoftrecoverysettings_set_overlapSelfRegions(this.__wbg_ptr, A2);
  }
  set overlapSkinVolume(A2) {
    AI.rawsoftrecoverysettings_set_overlapSkinVolume(this.__wbg_ptr, A2);
  }
  set overlapSkipSelfTangled(A2) {
    AI.rawsoftrecoverysettings_set_overlapSkipSelfTangled(this.__wbg_ptr, A2);
  }
  set overlapSplit(A2) {
    AI.rawsoftrecoverysettings_set_overlapSplit(this.__wbg_ptr, A2);
  }
  set recoveryPace(A2) {
    AI.rawsoftrecoverysettings_set_recoveryPace(this.__wbg_ptr, A2);
  }
  set selfCrossingDetection(A2) {
    AI.rawsoftrecoverysettings_set_selfCrossingDetection(this.__wbg_ptr, A2);
  }
  set selfStandDown(A2) {
    AI.rawsoftrecoverysettings_set_selfStandDown(this.__wbg_ptr, A2);
  }
};
Symbol.dispose && (x.prototype[Symbol.dispose] = x.prototype.free);
var b = class {
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, JA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawvhacdparameters_free(A2, 0);
  }
  get alpha() {
    return AI.rawvhacdparameters_alpha(this.__wbg_ptr);
  }
  get beta() {
    return AI.rawvhacdparameters_beta(this.__wbg_ptr);
  }
  get concavity() {
    return AI.rawvhacdparameters_concavity(this.__wbg_ptr);
  }
  get convex_hull_approximation() {
    return 0 !== AI.rawvhacdparameters_convex_hull_approximation(this.__wbg_ptr);
  }
  get convex_hull_downsampling() {
    return AI.rawvhacdparameters_convex_hull_downsampling(this.__wbg_ptr) >>> 0;
  }
  get max_convex_hulls() {
    return AI.rawvhacdparameters_max_convex_hulls(this.__wbg_ptr) >>> 0;
  }
  constructor() {
    const A2 = AI.rawvhacdparameters_new();
    return this.__wbg_ptr = A2, JA.register(this, this.__wbg_ptr, this), this;
  }
  get plane_downsampling() {
    return AI.rawvhacdparameters_plane_downsampling(this.__wbg_ptr) >>> 0;
  }
  get resolution() {
    return AI.rawvhacdparameters_resolution(this.__wbg_ptr) >>> 0;
  }
  set alpha(A2) {
    AI.rawvhacdparameters_set_alpha(this.__wbg_ptr, A2);
  }
  set beta(A2) {
    AI.rawvhacdparameters_set_beta(this.__wbg_ptr, A2);
  }
  set concavity(A2) {
    AI.rawvhacdparameters_set_concavity(this.__wbg_ptr, A2);
  }
  set convex_hull_approximation(A2) {
    AI.rawvhacdparameters_set_convex_hull_approximation(this.__wbg_ptr, A2);
  }
  set convex_hull_downsampling(A2) {
    AI.rawvhacdparameters_set_convex_hull_downsampling(this.__wbg_ptr, A2);
  }
  set max_convex_hulls(A2) {
    AI.rawvhacdparameters_set_max_convex_hulls(this.__wbg_ptr, A2);
  }
  set plane_downsampling(A2) {
    AI.rawvhacdparameters_set_plane_downsampling(this.__wbg_ptr, A2);
  }
  set resolution(A2) {
    AI.rawvhacdparameters_set_resolution(this.__wbg_ptr, A2);
  }
};
Symbol.dispose && (b.prototype[Symbol.dispose] = b.prototype.free);
var O = class _O {
  static __wrap(A2) {
    const I2 = Object.create(_O.prototype);
    return I2.__wbg_ptr = A2, aA.register(I2, I2.__wbg_ptr, I2), I2;
  }
  __destroy_into_raw() {
    const A2 = this.__wbg_ptr;
    return this.__wbg_ptr = 0, aA.unregister(this), A2;
  }
  free() {
    const A2 = this.__destroy_into_raw();
    AI.__wbg_rawvector_free(A2, 0);
  }
  constructor(A2, I2) {
    const g2 = AI.rawvector_new(A2, I2);
    return this.__wbg_ptr = g2, aA.register(this, this.__wbg_ptr, this), this;
  }
  set x(A2) {
    AI.rawvector_set_x(this.__wbg_ptr, A2);
  }
  set y(A2) {
    AI.rawvector_set_y(this.__wbg_ptr, A2);
  }
  get x() {
    return AI.rawvector_x(this.__wbg_ptr);
  }
  xy() {
    const A2 = AI.rawvector_xy(this.__wbg_ptr);
    return _O.__wrap(A2);
  }
  get y() {
    return AI.rawvector_y(this.__wbg_ptr);
  }
  yx() {
    const A2 = AI.rawvector_yx(this.__wbg_ptr);
    return _O.__wrap(A2);
  }
  static zero() {
    const A2 = AI.rawvector_zero();
    return _O.__wrap(A2);
  }
};
Symbol.dispose && (O.prototype[Symbol.dispose] = O.prototype.free);
var f = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawbroadphase_free(A2, 1)));
var Z = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawccdsolver_free(A2, 1)));
var P = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawcharactercollision_free(A2, 1)));
var W = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawcolliderset_free(A2, 1)));
var X = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawcollidershapecasthit_free(A2, 1)));
var V = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawcontactforceevent_free(A2, 1)));
var j = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawcontactmanifold_free(A2, 1)));
var m = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawcontactpair_free(A2, 1)));
var z = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawdebugrenderpipeline_free(A2, 1)));
var u = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawdeserializedworld_free(A2, 1)));
var v = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_raweventqueue_free(A2, 1)));
var _ = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawgenericjoint_free(A2, 1)));
var $ = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawimpulsejointset_free(A2, 1)));
var AA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawintegrationparameters_free(A2, 1)));
var IA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawislandmanager_free(A2, 1)));
var gA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawkinematiccharactercontroller_free(A2, 1)));
var CA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawmultibodyjointset_free(A2, 1)));
var QA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawnarrowphase_free(A2, 1)));
var BA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawphysicspipeline_free(A2, 1)));
var EA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawpidcontroller_free(A2, 1)));
var iA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawpointcolliderprojection_free(A2, 1)));
var DA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawpointprojection_free(A2, 1)));
var oA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawraycolliderhit_free(A2, 1)));
var wA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawraycolliderintersection_free(A2, 1)));
var SA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawrayintersection_free(A2, 1)));
var hA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawrigidbodyset_free(A2, 1)));
var yA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawrotation_free(A2, 1)));
var GA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawserializationpipeline_free(A2, 1)));
var NA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawshape_free(A2, 1)));
var FA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawshapecasthit_free(A2, 1)));
var KA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawshapecontact_free(A2, 1)));
var sA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawsoftbodybuilder_free(A2, 1)));
var MA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawsoftbodymaterial_free(A2, 1)));
var UA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawsoftbodyset_free(A2, 1)));
var kA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawsoftbodytearevent_free(A2, 1)));
var RA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawsoftrecoverysettings_free(A2, 1)));
var JA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawvhacdparameters_free(A2, 1)));
var aA = "undefined" == typeof FinalizationRegistry ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry(((A2) => AI.__wbg_rawvector_free(A2, 1)));
function cA(A2) {
  VA === XA.length && XA.push(XA.length + 1);
  const I2 = VA;
  return VA = XA[I2], XA[I2] = A2, I2;
}
function YA(A2, I2) {
  if (!(A2 instanceof I2)) throw new Error(`expected instance of ${I2.name}`);
}
function LA(A2) {
  if (1 == uA) throw new Error("out of js stack");
  return XA[--uA] = A2, uA;
}
function qA(A2, I2) {
  return A2 >>>= 0, pA().subarray(A2 / 4, A2 / 4 + I2);
}
function HA(A2, I2) {
  return A2 >>>= 0, (function() {
    null !== TA && 0 !== TA.byteLength || (TA = new Int32Array(AI.memory.buffer));
    return TA;
  })().subarray(A2 / 4, A2 / 4 + I2);
}
function tA(A2, I2) {
  return A2 >>>= 0, OA().subarray(A2 / 4, A2 / 4 + I2);
}
function lA(A2, I2) {
  return A2 >>>= 0, ZA().subarray(A2 / 1, A2 / 1 + I2);
}
var rA = null;
function dA() {
  return (null === rA || true === rA.buffer.detached || void 0 === rA.buffer.detached && rA.buffer !== AI.memory.buffer) && (rA = new DataView(AI.memory.buffer)), rA;
}
var eA = null;
function pA() {
  return null !== eA && 0 !== eA.byteLength || (eA = new Float32Array(AI.memory.buffer)), eA;
}
var nA = null;
var TA = null;
function xA(A2, I2) {
  return (function(A3, I3) {
    $A += I3, $A >= 2146435072 && (_A = new TextDecoder("utf-8", { ignoreBOM: true, fatal: true }), _A.decode(), $A = I3);
    return _A.decode(ZA().subarray(A3, A3 + I3));
  })(A2 >>> 0, I2);
}
var bA = null;
function OA() {
  return null !== bA && 0 !== bA.byteLength || (bA = new Uint32Array(AI.memory.buffer)), bA;
}
var fA = null;
function ZA() {
  return null !== fA && 0 !== fA.byteLength || (fA = new Uint8Array(AI.memory.buffer)), fA;
}
function PA(A2) {
  return XA[A2];
}
function WA(A2, I2) {
  try {
    return A2.apply(this, I2);
  } catch (A3) {
    AI.__wbindgen_export(cA(A3));
  }
}
var XA = new Array(1024).fill(void 0);
XA.push(void 0, null, true, false);
var VA = XA.length;
function jA(A2) {
  return null == A2;
}
function mA(A2, I2) {
  const g2 = I2(4 * A2.length, 4) >>> 0;
  return OA().set(A2, g2 / 4), II = A2.length, g2;
}
function zA(A2, I2) {
  const g2 = I2(4 * A2.length, 4) >>> 0;
  return pA().set(A2, g2 / 4), II = A2.length, g2;
}
var uA = 1024;
function vA(A2) {
  const I2 = PA(A2);
  return (function(A3) {
    A3 < 1028 || (XA[A3] = VA, VA = A3);
  })(A2), I2;
}
var _A = new TextDecoder("utf-8", { ignoreBOM: true, fatal: true });
_A.decode();
var $A = 0;
var AI;
var II = 0;
async function gI(A2) {
  if (void 0 !== AI) return AI;
  void 0 !== A2 && (Object.getPrototypeOf(A2) === Object.prototype ? { module_or_path: A2 } = A2 : console.warn("using deprecated parameters for the initialization function; pass a single object instead")), void 0 === A2 && (A2 = new URL("rapier_wasm2d_bg.wasm", "<deleted>"));
  const I2 = /* @__PURE__ */ (function() {
    const A3 = { __proto__: null, __wbg___wbindgen_boolean_get_5b446f51afd21013: function(A4) {
      const I3 = PA(A4), g3 = "boolean" == typeof I3 ? I3 : void 0;
      return jA(g3) ? 16777215 : g3 ? 1 : 0;
    }, __wbg___wbindgen_is_function_1f9d30630b8b1d3d: function(A4) {
      return "function" == typeof PA(A4);
    }, __wbg___wbindgen_is_undefined_8865fb403f8fe9d8: function(A4) {
      return void 0 === PA(A4);
    }, __wbg___wbindgen_number_get_2e0e7dee9f701a71: function(A4, I3) {
      const g3 = PA(I3), C3 = "number" == typeof g3 ? g3 : void 0;
      dA().setFloat64(A4 + 8, jA(C3) ? 0 : C3, true), dA().setInt32(A4 + 0, !jA(C3), true);
    }, __wbg___wbindgen_throw_41e9ee4f547fc59a: function(A4, I3) {
      throw new Error(xA(A4, I3));
    }, __wbg_bind_e7f12e49a3040c89: function(A4, I3, g3, C3) {
      return cA(PA(A4).bind(PA(I3), PA(g3), PA(C3)));
    }, __wbg_call_1875a20c43a36133: function() {
      return WA((function(A4, I3, g3, C3) {
        return cA(PA(A4).call(PA(I3), PA(g3), PA(C3)));
      }), arguments);
    }, __wbg_call_187d372bd5fdd4aa: function() {
      return WA((function(A4, I3, g3) {
        return cA(PA(A4).call(PA(I3), PA(g3)));
      }), arguments);
    }, __wbg_call_939a2607c4484b0b: function() {
      return WA((function(A4, I3, g3, C3, Q2) {
        return cA(PA(A4).call(PA(I3), PA(g3), PA(C3), PA(Q2)));
      }), arguments);
    }, __wbg_length_58572db4c38f3c3e: function(A4) {
      return PA(A4).length;
    }, __wbg_length_7f3c00c40364105e: function(A4) {
      return PA(A4).length;
    }, __wbg_new_from_slice_9a868026ffa4208a: function(A4, I3) {
      return cA(new Uint8Array(lA(A4, I3)));
    }, __wbg_new_with_length_cc0362bfe8499e5a: function(A4) {
      return cA(new Float32Array(A4 >>> 0));
    }, __wbg_now_e7c6795a7f81e10f: function(A4) {
      return PA(A4).now();
    }, __wbg_performance_3fcf6e32a7e1ed0a: function(A4) {
      return cA(PA(A4).performance);
    }, __wbg_prototypesetcall_bc27214492979395: function(A4, I3, g3) {
      Uint8Array.prototype.set.call(lA(A4, I3), PA(g3));
    }, __wbg_rawcontactforceevent_new: function(A4) {
      return cA(B.__wrap(A4));
    }, __wbg_rawraycolliderintersection_new: function(A4) {
      return cA(c.__wrap(A4));
    }, __wbg_rawshape_unwrap: function(A4) {
      return t.__unwrap(PA(A4));
    }, __wbg_rawsoftbodytearevent_new: function(A4) {
      return cA(T.__wrap(A4));
    }, __wbg_set_070bd465f1c195a4: function(A4, I3, g3) {
      PA(A4).set(qA(I3, g3));
    }, __wbg_set_index_3a9fd81ba7ece0c0: function(A4, I3, g3) {
      PA(A4)[I3 >>> 0] = g3;
    }, __wbg_static_accessor_GLOBAL_266715b9d96ba635: function() {
      const A4 = "undefined" == typeof global ? null : global;
      return jA(A4) ? 0 : cA(A4);
    }, __wbg_static_accessor_GLOBAL_THIS_10fb7dc1ae063179: function() {
      const A4 = "undefined" == typeof globalThis ? null : globalThis;
      return jA(A4) ? 0 : cA(A4);
    }, __wbg_static_accessor_SELF_0b583911f537483a: function() {
      const A4 = "undefined" == typeof self ? null : self;
      return jA(A4) ? 0 : cA(A4);
    }, __wbg_static_accessor_WINDOW_d7f903d1508cbdc4: function() {
      const A4 = "undefined" == typeof window ? null : window;
      return jA(A4) ? 0 : cA(A4);
    }, __wbindgen_generic_0000000000000001: function(A4) {
      return cA(A4);
    }, __wbindgen_object_clone_ref: function(A4) {
      return cA(PA(A4));
    }, __wbindgen_object_drop_ref: function(A4) {
      vA(A4);
    } };
    return { __proto__: null, "./rapier_wasm2d_bg.js": A3 };
  })();
  ("string" == typeof A2 || "function" == typeof Request && A2 instanceof Request || "function" == typeof URL && A2 instanceof URL) && (A2 = fetch(A2));
  const { instance: g2, module: C2 } = await (async function(A3, I3) {
    if ("function" == typeof Response && A3 instanceof Response) {
      if (!A3.ok) throw new Error(`failed to fetch Wasm: ${A3.status} ${A3.statusText} fetching '${A3.url}'`);
      if ("function" == typeof WebAssembly.instantiateStreaming) try {
        return await WebAssembly.instantiateStreaming(A3, I3);
      } catch (I4) {
        if (!(function(A4) {
          switch (A4) {
            case "basic":
            case "cors":
            case "default":
              return true;
          }
          return false;
        })(A3.type) || "application/wasm" === A3.headers.get("Content-Type")) throw I4;
        console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", I4);
      }
      const g3 = await A3.arrayBuffer();
      return await WebAssembly.instantiate(g3, I3);
    }
    {
      const g3 = await WebAssembly.instantiate(A3, I3);
      return g3 instanceof WebAssembly.Instance ? { instance: g3, module: A3 } : g3;
    }
  })(await A2, I2);
  return (function(A3, I3) {
    return AI = A3.exports, rA = null, eA = null, nA = null, TA = null, bA = null, fA = null, AI;
  })(g2);
}
var CI = new Float32Array(16);
var QI = class {
  constructor(A2, I2) {
    this.x = A2, this.y = I2;
  }
};
var BI = class _BI {
  static new(A2, I2) {
    return new QI(A2, I2);
  }
  static zeros() {
    return _BI.new(0, 0);
  }
  static fromBuffer(A2, I2) {
    return A2 ? (null != I2 || (I2 = _BI.zeros()), I2.x = A2[0], I2.y = A2[1], I2) : null;
  }
  static fromRaw(A2) {
    if (!A2) return null;
    let I2 = _BI.new(A2.x, A2.y);
    return A2.free(), I2;
  }
  static intoRaw(A2) {
    return new O(A2.x, A2.y);
  }
  static copy(A2, I2) {
    A2.x = I2.x, A2.y = I2.y;
  }
};
var EI = class {
  static identity() {
    return 0;
  }
  static fromRaw(A2) {
    if (!A2) return null;
    let I2 = A2.angle;
    return A2.free(), I2;
  }
  static intoRaw(A2) {
    return q.fromAngle(A2);
  }
};
var iI;
var DI;
var oI;
var wI;
var SI;
var hI;
var yI;
var GI;
var NI;
var FI;
var KI;
var sI;
var MI;
var UI;
var kI;
var RI;
var JI;
var aI;
var cI;
var YI;
var LI;
var qI;
var HI;
!(function(A2) {
  A2[A2.Dynamic = 0] = "Dynamic", A2[A2.Fixed = 1] = "Fixed", A2[A2.KinematicPositionBased = 2] = "KinematicPositionBased", A2[A2.KinematicVelocityBased = 3] = "KinematicVelocityBased", A2[A2.SoftFrame = 4] = "SoftFrame";
})(iI || (iI = {}));
var tI = class {
  constructor(A2, I2, g2) {
    this.rawSet = A2, this.colliderSet = I2, this.handle = g2;
  }
  finalizeDeserialization(A2) {
    this.colliderSet = A2;
  }
  isValid() {
    return this.rawSet.contains(this.handle);
  }
  lockTranslations(A2, I2) {
    return this.rawSet.rbLockTranslations(this.handle, A2, I2);
  }
  lockRotations(A2, I2) {
    return this.rawSet.rbLockRotations(this.handle, A2, I2);
  }
  setEnabledTranslations(A2, I2, g2) {
    return this.rawSet.rbSetEnabledTranslations(this.handle, A2, I2, g2);
  }
  restrictTranslations(A2, I2, g2) {
    this.setEnabledTranslations(A2, A2, g2);
  }
  dominanceGroup() {
    return this.rawSet.rbDominanceGroup(this.handle);
  }
  setDominanceGroup(A2) {
    this.rawSet.rbSetDominanceGroup(this.handle, A2);
  }
  additionalSolverIterations() {
    return this.rawSet.rbAdditionalSolverIterations(this.handle);
  }
  additionalPgsIterations() {
    return this.rawSet.rbAdditionalPgsIterations(this.handle);
  }
  setAdditionalPgsIterations(A2) {
    this.rawSet.rbSetAdditionalPgsIterations(this.handle, A2);
  }
  isSoftFrame() {
    return this.rawSet.rbIsSoftFrame(this.handle);
  }
  softBody() {
    let A2 = this.rawSet.rbSoftBody(this.handle);
    return void 0 === A2 ? null : A2;
  }
  softCluster() {
    let A2 = this.rawSet.rbSoftCluster(this.handle);
    return void 0 === A2 ? null : A2;
  }
  setAdditionalSolverIterations(A2) {
    this.rawSet.rbSetAdditionalSolverIterations(this.handle, A2);
  }
  enableCcd(A2) {
    this.rawSet.rbEnableCcd(this.handle, A2);
  }
  setSoftCcdPrediction(A2) {
    this.rawSet.rbSetSoftCcdPrediction(this.handle, A2);
  }
  softCcdPrediction() {
    return this.rawSet.rbSoftCcdPrediction(this.handle);
  }
  translation(A2) {
    return this.rawSet.rbTranslation(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  rotation() {
    return this.rawSet.rbRotation(this.handle);
  }
  nextTranslation(A2) {
    return this.rawSet.rbNextTranslation(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  nextRotation() {
    return this.rawSet.rbNextRotation(this.handle);
  }
  setTranslation(A2, I2) {
    this.rawSet.rbSetTranslation(this.handle, A2.x, A2.y, I2);
  }
  setLinvel(A2, I2) {
    let g2 = BI.intoRaw(A2);
    this.rawSet.rbSetLinvel(this.handle, g2, I2), g2.free();
  }
  gravityScale() {
    return this.rawSet.rbGravityScale(this.handle);
  }
  setGravityScale(A2, I2) {
    this.rawSet.rbSetGravityScale(this.handle, A2, I2);
  }
  setRotation(A2, I2) {
    this.rawSet.rbSetRotation(this.handle, A2, I2);
  }
  setAngvel(A2, I2) {
    this.rawSet.rbSetAngvel(this.handle, A2, I2);
  }
  setNextKinematicTranslation(A2) {
    this.rawSet.rbSetNextKinematicTranslation(this.handle, A2.x, A2.y);
  }
  setNextKinematicRotation(A2) {
    this.rawSet.rbSetNextKinematicRotation(this.handle, A2);
  }
  linvel(A2) {
    return this.rawSet.rbLinvel(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  velocityAtPoint(A2, I2) {
    const g2 = BI.intoRaw(A2);
    return this.rawSet.rbVelocityAtPoint(this.handle, g2, CI), g2.free(), BI.fromBuffer(CI, I2);
  }
  angvel() {
    return this.rawSet.rbAngvel(this.handle);
  }
  mass() {
    return this.rawSet.rbMass(this.handle);
  }
  effectiveInvMass(A2) {
    return this.rawSet.rbEffectiveInvMass(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  invMass() {
    return this.rawSet.rbInvMass(this.handle);
  }
  localCom(A2) {
    return this.rawSet.rbLocalCom(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  worldCom(A2) {
    return this.rawSet.rbWorldCom(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  invPrincipalInertia() {
    return this.rawSet.rbInvPrincipalInertia(this.handle);
  }
  principalInertia() {
    return this.rawSet.rbPrincipalInertia(this.handle);
  }
  effectiveWorldInvInertia() {
    return this.rawSet.rbEffectiveWorldInvInertia(this.handle);
  }
  effectiveAngularInertia() {
    return this.rawSet.rbEffectiveAngularInertia(this.handle);
  }
  sleep() {
    this.rawSet.rbSleep(this.handle);
  }
  wakeUp() {
    this.rawSet.rbWakeUp(this.handle);
  }
  isCcdEnabled() {
    return this.rawSet.rbIsCcdEnabled(this.handle);
  }
  numColliders() {
    return this.rawSet.rbNumColliders(this.handle);
  }
  collider(A2) {
    return this.colliderSet.get(this.rawSet.rbCollider(this.handle, A2));
  }
  setEnabled(A2) {
    this.rawSet.rbSetEnabled(this.handle, A2);
  }
  isEnabled() {
    return this.rawSet.rbIsEnabled(this.handle);
  }
  bodyType() {
    return this.rawSet.rbBodyType(this.handle);
  }
  setBodyType(A2, I2) {
    return this.rawSet.rbSetBodyType(this.handle, A2, I2);
  }
  isSleeping() {
    return this.rawSet.rbIsSleeping(this.handle);
  }
  isMoving() {
    return this.rawSet.rbIsMoving(this.handle);
  }
  isFixed() {
    return this.rawSet.rbIsFixed(this.handle);
  }
  isKinematic() {
    return this.rawSet.rbIsKinematic(this.handle);
  }
  isDynamic() {
    return this.rawSet.rbIsDynamic(this.handle);
  }
  linearDamping() {
    return this.rawSet.rbLinearDamping(this.handle);
  }
  angularDamping() {
    return this.rawSet.rbAngularDamping(this.handle);
  }
  setLinearDamping(A2) {
    this.rawSet.rbSetLinearDamping(this.handle, A2);
  }
  recomputeMassPropertiesFromColliders() {
    this.rawSet.rbRecomputeMassPropertiesFromColliders(this.handle, this.colliderSet.raw);
  }
  setAdditionalMass(A2, I2) {
    this.rawSet.rbSetAdditionalMass(this.handle, A2, I2);
  }
  setAdditionalMassProperties(A2, I2, g2, C2) {
    let Q2 = BI.intoRaw(I2);
    this.rawSet.rbSetAdditionalMassProperties(this.handle, A2, Q2, g2, C2), Q2.free();
  }
  setAngularDamping(A2) {
    this.rawSet.rbSetAngularDamping(this.handle, A2);
  }
  resetForces(A2) {
    this.rawSet.rbResetForces(this.handle, A2);
  }
  resetTorques(A2) {
    this.rawSet.rbResetTorques(this.handle, A2);
  }
  addForce(A2, I2) {
    const g2 = BI.intoRaw(A2);
    this.rawSet.rbAddForce(this.handle, g2, I2), g2.free();
  }
  applyImpulse(A2, I2) {
    const g2 = BI.intoRaw(A2);
    this.rawSet.rbApplyImpulse(this.handle, g2, I2), g2.free();
  }
  addTorque(A2, I2) {
    this.rawSet.rbAddTorque(this.handle, A2, I2);
  }
  applyTorqueImpulse(A2, I2) {
    this.rawSet.rbApplyTorqueImpulse(this.handle, A2, I2);
  }
  addForceAtPoint(A2, I2, g2) {
    const C2 = BI.intoRaw(A2), Q2 = BI.intoRaw(I2);
    this.rawSet.rbAddForceAtPoint(this.handle, C2, Q2, g2), C2.free(), Q2.free();
  }
  applyImpulseAtPoint(A2, I2, g2) {
    const C2 = BI.intoRaw(A2), Q2 = BI.intoRaw(I2);
    this.rawSet.rbApplyImpulseAtPoint(this.handle, C2, Q2, g2), C2.free(), Q2.free();
  }
  userForce(A2) {
    return this.rawSet.rbUserForce(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  userTorque() {
    return this.rawSet.rbUserTorque(this.handle);
  }
};
var lI = class _lI {
  constructor(A2) {
    this.enabled = true, this.status = A2, this.translation = BI.zeros(), this.rotation = EI.identity(), this.gravityScale = 1, this.linvel = BI.zeros(), this.mass = 0, this.massOnly = false, this.centerOfMass = BI.zeros(), this.translationsEnabledX = true, this.translationsEnabledY = true, this.angvel = 0, this.principalAngularInertia = 0, this.rotationsEnabled = true, this.linearDamping = 0, this.angularDamping = 0, this.canSleep = true, this.sleeping = false, this.ccdEnabled = false, this.softCcdPrediction = 0, this.dominanceGroup = 0, this.additionalSolverIterations = 0, this.additionalPgsIterations = 0;
  }
  static dynamic() {
    return new _lI(iI.Dynamic);
  }
  static kinematicPositionBased() {
    return new _lI(iI.KinematicPositionBased);
  }
  static kinematicVelocityBased() {
    return new _lI(iI.KinematicVelocityBased);
  }
  static fixed() {
    return new _lI(iI.Fixed);
  }
  static newDynamic() {
    return new _lI(iI.Dynamic);
  }
  static newKinematicPositionBased() {
    return new _lI(iI.KinematicPositionBased);
  }
  static newKinematicVelocityBased() {
    return new _lI(iI.KinematicVelocityBased);
  }
  static newStatic() {
    return new _lI(iI.Fixed);
  }
  setDominanceGroup(A2) {
    return this.dominanceGroup = A2, this;
  }
  setAdditionalSolverIterations(A2) {
    return this.additionalSolverIterations = A2, this;
  }
  setAdditionalPgsIterations(A2) {
    return this.additionalPgsIterations = A2, this;
  }
  setEnabled(A2) {
    return this.enabled = A2, this;
  }
  setTranslation(A2, I2) {
    if ("number" != typeof A2 || "number" != typeof I2) throw TypeError("The translation components must be numbers.");
    return this.translation = { x: A2, y: I2 }, this;
  }
  setRotation(A2) {
    return this.rotation = A2, this;
  }
  setGravityScale(A2) {
    return this.gravityScale = A2, this;
  }
  setAdditionalMass(A2) {
    return this.mass = A2, this.massOnly = true, this;
  }
  setLinvel(A2, I2) {
    if ("number" != typeof A2 || "number" != typeof I2) throw TypeError("The linvel components must be numbers.");
    return this.linvel = { x: A2, y: I2 }, this;
  }
  setAngvel(A2) {
    return this.angvel = A2, this;
  }
  setAdditionalMassProperties(A2, I2, g2) {
    return this.mass = A2, BI.copy(this.centerOfMass, I2), this.principalAngularInertia = g2, this.massOnly = false, this;
  }
  enabledTranslations(A2, I2) {
    return this.translationsEnabledX = A2, this.translationsEnabledY = I2, this;
  }
  restrictTranslations(A2, I2) {
    return this.enabledTranslations(A2, I2);
  }
  lockTranslations() {
    return this.restrictTranslations(false, false);
  }
  lockRotations() {
    return this.rotationsEnabled = false, this;
  }
  setLinearDamping(A2) {
    return this.linearDamping = A2, this;
  }
  setAngularDamping(A2) {
    return this.angularDamping = A2, this;
  }
  setCanSleep(A2) {
    return this.canSleep = A2, this;
  }
  setSleeping(A2) {
    return this.sleeping = A2, this;
  }
  setCcdEnabled(A2) {
    return this.ccdEnabled = A2, this;
  }
  setSoftCcdPrediction(A2) {
    return this.softCcdPrediction = A2, this;
  }
  setUserData(A2) {
    return this.userData = A2, this;
  }
};
var rI = class {
  constructor() {
    this.fconv = new Float64Array(1), this.uconv = new Uint32Array(this.fconv.buffer), this.data = new Array(), this.size = 0;
  }
  set(A2, I2) {
    let g2 = this.index(A2);
    for (; this.data.length <= g2; ) this.data.push(null);
    null == this.data[g2] && (this.size += 1), this.data[g2] = I2;
  }
  len() {
    return this.size;
  }
  delete(A2) {
    let I2 = this.index(A2);
    I2 < this.data.length && (null != this.data[I2] && (this.size -= 1), this.data[I2] = null);
  }
  clear() {
    this.data = new Array();
  }
  get(A2) {
    let I2 = this.index(A2);
    return I2 < this.data.length ? this.data[I2] : null;
  }
  forEach(A2) {
    for (const I2 of this.data) null != I2 && A2(I2);
  }
  getAll() {
    return this.data.filter(((A2) => null != A2));
  }
  index(A2) {
    return this.fconv[0] = A2, this.uconv[0];
  }
};
var dI = class {
  constructor(A2) {
    this.raw = A2 || new L(), this.map = new rI(), A2 && A2.forEachRigidBodyHandle(((I2) => {
      this.map.set(I2, new tI(A2, null, I2));
    }));
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0, this.map && this.map.clear(), this.map = void 0;
  }
  finalizeDeserialization(A2) {
    this.map.forEach(((I2) => I2.finalizeDeserialization(A2)));
  }
  createRigidBody(A2, I2) {
    let g2 = BI.intoRaw(I2.translation), C2 = EI.intoRaw(I2.rotation), Q2 = BI.intoRaw(I2.linvel), B2 = BI.intoRaw(I2.centerOfMass), E2 = this.raw.createRigidBody(I2.enabled, g2, C2, I2.gravityScale, I2.mass, I2.massOnly, B2, Q2, I2.angvel, I2.principalAngularInertia, I2.translationsEnabledX, I2.translationsEnabledY, I2.rotationsEnabled, I2.linearDamping, I2.angularDamping, I2.status, I2.canSleep, I2.sleeping, I2.softCcdPrediction, I2.ccdEnabled, I2.dominanceGroup, I2.additionalSolverIterations, I2.additionalPgsIterations);
    g2.free(), C2.free(), Q2.free(), B2.free();
    const i2 = new tI(this.raw, A2, E2);
    return i2.userData = I2.userData, this.map.set(E2, i2), i2;
  }
  remove(A2, I2, g2, C2, Q2, B2) {
    for (let I3 = 0; I3 < this.raw.rbNumColliders(A2); I3 += 1) g2.unmap(this.raw.rbCollider(A2, I3));
    Q2.forEachJointHandleAttachedToRigidBody(A2, ((A3) => Q2.unmap(A3))), B2.forEachJointHandleAttachedToRigidBody(A2, ((A3) => B2.unmap(A3))), this.raw.remove(A2, I2.raw, g2.raw, C2.raw, Q2.raw, B2.raw), this.map.delete(A2), g2.unmapRemovedColliders();
  }
  mapNewBodies(A2) {
    this.raw.forEachRigidBodyHandle(((I2) => {
      this.map.get(I2) || this.map.set(I2, new tI(this.raw, A2, I2));
    }));
  }
  unmapRemovedBodies() {
    for (let A2 of this.map.getAll()) this.raw.contains(A2.handle) || this.map.delete(A2.handle);
  }
  len() {
    return this.map.len();
  }
  contains(A2) {
    return null != this.get(A2);
  }
  get(A2) {
    return this.map.get(A2);
  }
  forEach(A2) {
    this.map.forEach(A2);
  }
  forEachActiveRigidBody(A2, I2) {
    A2.forEachActiveRigidBodyHandle(((A3) => {
      I2(this.get(A3));
    }));
  }
  getAll() {
    return this.map.getAll();
  }
};
!(function(A2) {
  A2[A2.Vertex = 0] = "Vertex", A2[A2.Face = 1] = "Face", A2[A2.Unknown = 2] = "Unknown";
})(DI || (DI = {}));
var eI = class {
  constructor(A2, I2) {
    this.origin = A2, this.dir = I2;
  }
  pointAt(A2) {
    return { x: this.origin.x + this.dir.x * A2, y: this.origin.y + this.dir.y * A2 };
  }
};
var pI = class _pI {
  constructor(A2, I2, g2, C2) {
    this.featureType = DI.Unknown, this.featureId = void 0, this.timeOfImpact = A2, this.normal = I2, void 0 !== C2 && (this.featureId = C2), void 0 !== g2 && (this.featureType = g2);
  }
  static fromBuffer(A2, I2) {
    return A2 ? (A2.normal(CI), null != I2 || (I2 = new _pI(0, BI.zeros())), I2.timeOfImpact = A2.time_of_impact(), I2.normal = BI.fromBuffer(CI, I2.normal), I2.featureType = A2.featureType(), I2.featureId = A2.featureId(), A2.free(), I2) : null;
  }
};
var nI = class _nI {
  constructor(A2, I2, g2, C2, Q2) {
    this.featureType = DI.Unknown, this.featureId = void 0, this.collider = A2, this.timeOfImpact = I2, this.normal = g2, void 0 !== Q2 && (this.featureId = Q2), void 0 !== C2 && (this.featureType = C2);
  }
  static fromBuffer(A2, I2, g2) {
    return I2 ? (I2.normal(CI), null != g2 || (g2 = new _nI(null, 0, BI.zeros())), g2.collider = A2.get(I2.colliderHandle()), g2.timeOfImpact = I2.time_of_impact(), g2.normal = BI.fromBuffer(CI, g2.normal), g2.featureType = I2.featureType(), g2.featureId = I2.featureId(), I2.free(), g2) : null;
  }
};
var TI = class _TI {
  constructor(A2, I2) {
    this.collider = A2, this.timeOfImpact = I2;
  }
  static fromRaw(A2, I2) {
    if (!I2) return null;
    const g2 = new _TI(A2.get(I2.colliderHandle()), I2.timeOfImpact());
    return I2.free(), g2;
  }
};
var xI = class _xI {
  constructor(A2, I2) {
    this.point = A2, this.isInside = I2;
  }
  static fromBuffer(A2, I2) {
    return A2 ? (A2.point(CI), null != I2 || (I2 = new _xI(BI.zeros(), false)), I2.point = BI.fromBuffer(CI, I2.point), I2.isInside = A2.isInside(), A2.free(), I2) : null;
  }
};
var bI = class _bI {
  constructor(A2, I2, g2, C2, Q2) {
    this.featureType = DI.Unknown, this.featureId = void 0, this.collider = A2, this.point = I2, this.isInside = g2, void 0 !== Q2 && (this.featureId = Q2), void 0 !== C2 && (this.featureType = C2);
  }
  static fromBuffer(A2, I2, g2) {
    return I2 ? (I2.point(CI), null != g2 || (g2 = new _bI(null, BI.zeros(), false)), g2.collider = A2.get(I2.colliderHandle()), g2.point = BI.fromBuffer(CI, g2.point), g2.isInside = I2.isInside(), g2.featureType = I2.featureType(), g2.featureId = I2.featureId(), I2.free(), g2) : null;
  }
};
var OI = class _OI {
  constructor(A2, I2, g2, C2, Q2) {
    this.time_of_impact = A2, this.witness1 = I2, this.witness2 = g2, this.normal1 = C2, this.normal2 = Q2;
  }
  static fromBuffer(A2, I2, g2) {
    return I2 ? (null != g2 || (g2 = new _OI(0, BI.zeros(), BI.zeros(), BI.zeros(), BI.zeros())), g2.time_of_impact = I2[0], g2.witness1.x = I2[1], g2.witness1.y = I2[2], g2.witness2.x = I2[3], g2.witness2.y = I2[4], g2.normal1.x = I2[5], g2.normal1.y = I2[6], g2.normal2.x = I2[7], g2.normal2.y = I2[8], g2) : null;
  }
};
var fI = class _fI extends OI {
  constructor(A2, I2, g2, C2, Q2, B2) {
    super(I2, g2, C2, Q2, B2), this.collider = A2;
  }
  static fromBuffer(A2, I2, g2) {
    return I2 ? (null != g2 || (g2 = new _fI(null, 0, BI.zeros(), BI.zeros(), BI.zeros(), BI.zeros())), g2.collider = A2, g2.time_of_impact = I2[0], g2.witness1.x = I2[1], g2.witness1.y = I2[2], g2.witness2.x = I2[3], g2.witness2.y = I2[4], g2.normal1.x = I2[5], g2.normal1.y = I2[6], g2.normal2.x = I2[7], g2.normal2.y = I2[8], g2) : null;
  }
};
var ZI = class {
  constructor(I2) {
    this.raw = I2 || new A();
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  castRay(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2) {
    let S2 = BI.intoRaw(C2.origin), h2 = BI.intoRaw(C2.dir), y2 = TI.fromRaw(g2, this.raw.castRay(A2.raw, I2.raw, g2.raw, S2, h2, Q2, B2, E2, i2, D2, o2, w2));
    return S2.free(), h2.free(), y2;
  }
  castRayAndGetNormal(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2) {
    let h2 = BI.intoRaw(C2.origin), y2 = BI.intoRaw(C2.dir), G2 = nI.fromBuffer(g2, this.raw.castRayAndGetNormal(A2.raw, I2.raw, g2.raw, h2, y2, Q2, B2, E2, i2, D2, o2, w2), S2);
    return h2.free(), y2.free(), G2;
  }
  intersectionsWithRay(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2) {
    let h2 = BI.intoRaw(C2.origin), y2 = BI.intoRaw(C2.dir);
    this.raw.intersectionsWithRay(A2.raw, I2.raw, g2.raw, h2, y2, Q2, B2, ((A3) => E2(nI.fromBuffer(g2, A3))), i2, D2, o2, w2, S2), h2.free(), y2.free();
  }
  intersectionWithShape(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2) {
    let S2 = BI.intoRaw(C2), h2 = EI.intoRaw(Q2), y2 = B2.intoRaw(), G2 = this.raw.intersectionWithShape(A2.raw, I2.raw, g2.raw, S2, h2, y2, E2, i2, D2, o2, w2);
    return S2.free(), h2.free(), y2.free(), G2;
  }
  projectPoint(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2) {
    let S2 = BI.intoRaw(C2), h2 = bI.fromBuffer(g2, this.raw.projectPoint(A2.raw, I2.raw, g2.raw, S2, Q2, B2, E2, i2, D2, o2), w2);
    return S2.free(), h2;
  }
  projectPointAndGetFeature(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2) {
    let w2 = BI.intoRaw(C2), S2 = bI.fromBuffer(g2, this.raw.projectPointAndGetFeature(A2.raw, I2.raw, g2.raw, w2, Q2, B2, E2, i2, D2), o2);
    return w2.free(), S2;
  }
  intersectionsWithPoint(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2) {
    let w2 = BI.intoRaw(C2);
    this.raw.intersectionsWithPoint(A2.raw, I2.raw, g2.raw, w2, Q2, B2, E2, i2, D2, o2), w2.free();
  }
  castShape(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2, h2, y2, G2, N2) {
    let F2 = BI.intoRaw(C2), K2 = EI.intoRaw(Q2), s2 = BI.intoRaw(B2), M2 = E2.intoRaw();
    const U2 = this.raw.castShape(A2.raw, I2.raw, g2.raw, F2, K2, s2, M2, i2, D2, o2, w2, S2, h2, y2, G2);
    let k2 = null;
    if (U2) {
      const A3 = U2.colliderHandle();
      U2.getComponents(CI), k2 = fI.fromBuffer(g2.get(A3), CI, N2), U2.free();
    }
    return F2.free(), K2.free(), s2.free(), M2.free(), k2;
  }
  intersectionsWithShape(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2) {
    let h2 = BI.intoRaw(C2), y2 = EI.intoRaw(Q2), G2 = B2.intoRaw();
    this.raw.intersectionsWithShape(A2.raw, I2.raw, g2.raw, h2, y2, G2, E2, i2, D2, o2, w2, S2), h2.free(), y2.free(), G2.free();
  }
  collidersWithAabbIntersectingAabb(A2, I2, g2, C2, Q2, B2) {
    let E2 = BI.intoRaw(C2), i2 = BI.intoRaw(Q2);
    this.raw.collidersWithAabbIntersectingAabb(A2.raw, I2.raw, g2.raw, E2, i2, B2), E2.free(), i2.free();
  }
};
var PI = class {
  constructor(A2) {
    this.raw = A2 || new M(), this.tempManifold = new WI(null);
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  contactPairsWith(A2, I2) {
    this.raw.contact_pairs_with(A2, I2);
  }
  intersectionPairsWith(A2, I2) {
    this.raw.intersection_pairs_with(A2, I2);
  }
  contactPair(A2, I2, g2, C2) {
    const Q2 = this.raw.contact_pair(A2, I2);
    if (Q2) {
      const I3 = Q2.collider1() != A2;
      let B2;
      for (B2 = 0; B2 < Q2.numContactManifolds(); ++B2) this.tempManifold.bodies = g2, this.tempManifold.raw = Q2.contactManifold(B2), this.tempManifold.raw && C2(this.tempManifold, I3), this.tempManifold.free();
      Q2.free();
    }
  }
  intersectionPair(A2, I2) {
    return this.raw.intersection_pair(A2, I2);
  }
};
var WI = class {
  constructor(A2, I2) {
    this.raw = A2, this.bodies = I2;
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  normal(A2) {
    return this.raw.normal(CI), BI.fromBuffer(CI, A2);
  }
  localNormal1(A2) {
    return this.raw.local_n1(CI), BI.fromBuffer(CI, A2);
  }
  localNormal2(A2) {
    return this.raw.local_n2(CI), BI.fromBuffer(CI, A2);
  }
  subshape1() {
    return this.raw.subshape1();
  }
  subshape2() {
    return this.raw.subshape2();
  }
  numContacts() {
    return this.raw.num_contacts();
  }
  localContactPoint1(A2, I2) {
    return this.raw.contact_local_p1(A2, CI) ? BI.fromBuffer(CI, I2) : null;
  }
  localContactPoint2(A2, I2) {
    return this.raw.contact_local_p2(A2, CI) ? BI.fromBuffer(CI, I2) : null;
  }
  contactDist(A2) {
    return this.raw.contact_dist(A2);
  }
  contactFid1(A2) {
    return this.raw.contact_fid1(A2);
  }
  contactFid2(A2) {
    return this.raw.contact_fid2(A2);
  }
  contactImpulse(A2) {
    return this.raw.contact_impulse(A2);
  }
  contactTangentImpulse(A2) {
    return this.raw.contact_tangent_impulse(A2);
  }
  numSolverContacts() {
    return this.raw.num_solver_contacts();
  }
  solverContactPoint(A2, I2) {
    return this.raw.solver_contact_point(this.bodies.raw, A2, CI) ? BI.fromBuffer(CI, I2) : null;
  }
  solverContactDist(A2) {
    return this.raw.solver_contact_dist(A2);
  }
  friction() {
    return this.raw.friction();
  }
  restitution() {
    return this.raw.restitution();
  }
  solverContactTangentVelocity(A2, I2) {
    return this.raw.solver_contact_tangent_velocity(A2, CI), BI.fromBuffer(CI, I2);
  }
};
var XI = class _XI {
  constructor(A2, I2, g2, C2, Q2) {
    this.distance = A2, this.point1 = I2, this.point2 = g2, this.normal1 = C2, this.normal2 = Q2;
  }
  static fromBuffer(A2, I2) {
    return A2 ? (A2.getComponents(CI), A2.free(), null != I2 || (I2 = new _XI(0, BI.zeros(), BI.zeros(), BI.zeros(), BI.zeros())), I2.distance = CI[0], I2.point1.x = CI[1], I2.point1.y = CI[2], I2.point2.x = CI[3], I2.point2.y = CI[4], I2.normal1.x = CI[5], I2.normal1.y = CI[6], I2.normal2.x = CI[7], I2.normal2.y = CI[8], I2) : null;
  }
};
var VI = class {
  static fromRaw(A2, I2) {
    const g2 = A2.coShapeType(I2);
    if (g2 === d.Compound) return Cg.fromRawShape(A2.coShape(I2));
    let C2, Q2, B2, E2, i2, D2;
    switch (g2) {
      case d.Ball:
        return new jI(A2.coRadius(I2));
      case d.Cuboid:
        return A2.coHalfExtents(I2, CI), new zI(CI[0], CI[1]);
      case d.RoundCuboid:
        return C2 = A2.coRoundRadius(I2), A2.coHalfExtents(I2, CI), new uI(CI[0], CI[1], C2);
      case d.Capsule:
        return E2 = A2.coHalfHeight(I2), i2 = A2.coRadius(I2), new vI(E2, i2);
      case d.Segment:
        return Q2 = A2.coVertices(I2), new _I(BI.new(Q2[0], Q2[1]), BI.new(Q2[2], Q2[3]));
      case d.Polyline:
        return Q2 = A2.coVertices(I2), B2 = A2.coIndices(I2), new Ig(Q2, B2, A2.coPolylineFlags(I2));
      case d.Triangle:
        return Q2 = A2.coVertices(I2), new $I(BI.new(Q2[0], Q2[1]), BI.new(Q2[2], Q2[3]), BI.new(Q2[4], Q2[5]));
      case d.RoundTriangle:
        return Q2 = A2.coVertices(I2), C2 = A2.coRoundRadius(I2), new Ag(BI.new(Q2[0], Q2[1]), BI.new(Q2[2], Q2[3]), BI.new(Q2[4], Q2[5]), C2);
      case d.HalfSpace:
        return A2.coHalfspaceNormal(I2, CI), D2 = BI.fromBuffer(CI), new mI(D2);
      case d.Voxels:
        const o2 = A2.coVoxelData(I2), w2 = A2.coVoxelSize(I2);
        return new gg(o2, w2);
      case d.TriMesh:
        Q2 = A2.coVertices(I2), B2 = A2.coIndices(I2);
        const S2 = A2.coTriMeshFlags(I2);
        return new Qg(Q2, B2, S2);
      case d.HeightField:
        const h2 = A2.coHeightfieldHeights(I2);
        A2.coHeightfieldScale(I2, CI);
        const y2 = { x: CI[0], y: CI[1] };
        return new ig(h2, y2);
      case d.ConvexPolygon:
        return Q2 = A2.coVertices(I2), new Bg(Q2, false);
      case d.RoundConvexPolygon:
        return Q2 = A2.coVertices(I2), C2 = A2.coRoundRadius(I2), new Eg(Q2, C2, false);
      default:
        throw new Error("unknown shape type: " + g2);
    }
  }
  static fromRawShape(A2) {
    if (!A2) return null;
    let I2, g2, C2, Q2, B2, E2, i2;
    const D2 = A2.shapeType();
    try {
      switch (D2) {
        case d.Ball:
          return new jI(A2.radius());
        case d.Cuboid:
          return I2 = BI.fromRaw(A2.halfExtents()), new zI(I2.x, I2.y);
        case d.RoundCuboid:
          return I2 = BI.fromRaw(A2.halfExtents()), g2 = A2.roundRadius(), new uI(I2.x, I2.y, g2);
        case d.Capsule:
          return B2 = A2.halfHeight(), E2 = A2.radius(), new vI(B2, E2);
        case d.Segment:
          return C2 = A2.vertices(), new _I(BI.new(C2[0], C2[1]), BI.new(C2[2], C2[3]));
        case d.Polyline:
          return C2 = A2.vertices(), Q2 = A2.indices(), new Ig(C2, Q2, A2.polylineFlags());
        case d.Triangle:
          return C2 = A2.vertices(), new $I(BI.new(C2[0], C2[1]), BI.new(C2[2], C2[3]), BI.new(C2[4], C2[5]));
        case d.RoundTriangle:
          return C2 = A2.vertices(), g2 = A2.roundRadius(), new Ag(BI.new(C2[0], C2[1]), BI.new(C2[2], C2[3]), BI.new(C2[4], C2[5]), g2);
        case d.HalfSpace:
          return i2 = BI.fromRaw(A2.halfspaceNormal()), new mI(i2);
        case d.Voxels:
          const o2 = A2.voxelData(), w2 = BI.fromRaw(A2.voxelSize());
          return new gg(o2, w2);
        case d.TriMesh:
          C2 = A2.vertices(), Q2 = A2.indices();
          const S2 = A2.triMeshFlags();
          return new Qg(C2, Q2, S2);
        case d.HeightField:
          const h2 = BI.fromRaw(A2.heightfieldScale()), y2 = A2.heightfieldHeights();
          return new ig(y2, h2);
        case d.ConvexPolygon:
          return C2 = A2.vertices(), new Bg(C2, false);
        case d.RoundConvexPolygon:
          return C2 = A2.vertices(), g2 = A2.roundRadius(), new Eg(C2, g2, false);
        case d.Compound:
          return Cg.fromRawShape(A2);
        default:
          throw new Error("unknown shape type: " + D2);
      }
    } finally {
      D2 !== d.Compound && A2.free();
    }
  }
  castShape(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2) {
    let S2 = BI.intoRaw(A2), h2 = EI.intoRaw(I2), y2 = BI.intoRaw(g2), G2 = BI.intoRaw(Q2), N2 = EI.intoRaw(B2), F2 = BI.intoRaw(E2), K2 = this.intoRaw(), s2 = C2.intoRaw();
    const M2 = K2.castShape(S2, h2, y2, s2, G2, N2, F2, i2, D2, o2);
    let U2 = null;
    return M2 && (M2.getComponents(CI), U2 = OI.fromBuffer(null, CI, w2), M2.free()), S2.free(), h2.free(), y2.free(), G2.free(), N2.free(), F2.free(), K2.free(), s2.free(), U2;
  }
  intersectsShape(A2, I2, g2, C2, Q2) {
    let B2 = BI.intoRaw(A2), E2 = EI.intoRaw(I2), i2 = BI.intoRaw(C2), D2 = EI.intoRaw(Q2), o2 = this.intoRaw(), w2 = g2.intoRaw(), S2 = o2.intersectsShape(B2, E2, w2, i2, D2);
    return B2.free(), E2.free(), i2.free(), D2.free(), o2.free(), w2.free(), S2;
  }
  contactShape(A2, I2, g2, C2, Q2, B2, E2) {
    let i2 = BI.intoRaw(A2), D2 = EI.intoRaw(I2), o2 = BI.intoRaw(C2), w2 = EI.intoRaw(Q2), S2 = this.intoRaw(), h2 = g2.intoRaw(), y2 = XI.fromBuffer(S2.contactShape(i2, D2, h2, o2, w2, B2), E2);
    return i2.free(), D2.free(), o2.free(), w2.free(), S2.free(), h2.free(), y2;
  }
  containsPoint(A2, I2, g2) {
    let C2 = BI.intoRaw(A2), Q2 = EI.intoRaw(I2), B2 = BI.intoRaw(g2), E2 = this.intoRaw(), i2 = E2.containsPoint(C2, Q2, B2);
    return C2.free(), Q2.free(), B2.free(), E2.free(), i2;
  }
  projectPoint(A2, I2, g2, C2, Q2) {
    let B2 = BI.intoRaw(A2), E2 = EI.intoRaw(I2), i2 = BI.intoRaw(g2), D2 = this.intoRaw(), o2 = xI.fromBuffer(D2.projectPoint(B2, E2, i2, C2), Q2);
    return B2.free(), E2.free(), i2.free(), D2.free(), o2;
  }
  intersectsRay(A2, I2, g2, C2) {
    let Q2 = BI.intoRaw(I2), B2 = EI.intoRaw(g2), E2 = BI.intoRaw(A2.origin), i2 = BI.intoRaw(A2.dir), D2 = this.intoRaw(), o2 = D2.intersectsRay(Q2, B2, E2, i2, C2);
    return Q2.free(), B2.free(), E2.free(), i2.free(), D2.free(), o2;
  }
  castRay(A2, I2, g2, C2, Q2) {
    let B2 = BI.intoRaw(I2), E2 = EI.intoRaw(g2), i2 = BI.intoRaw(A2.origin), D2 = BI.intoRaw(A2.dir), o2 = this.intoRaw(), w2 = o2.castRay(B2, E2, i2, D2, C2, Q2);
    return B2.free(), E2.free(), i2.free(), D2.free(), o2.free(), w2;
  }
  castRayAndGetNormal(A2, I2, g2, C2, Q2, B2) {
    let E2 = BI.intoRaw(I2), i2 = EI.intoRaw(g2), D2 = BI.intoRaw(A2.origin), o2 = BI.intoRaw(A2.dir), w2 = this.intoRaw(), S2 = pI.fromBuffer(w2.castRayAndGetNormal(E2, i2, D2, o2, C2, Q2), B2);
    return E2.free(), i2.free(), D2.free(), o2.free(), w2.free(), S2;
  }
};
!(function(A2) {
  A2[A2.Ball = 0] = "Ball", A2[A2.Cuboid = 1] = "Cuboid", A2[A2.Capsule = 2] = "Capsule", A2[A2.Segment = 3] = "Segment", A2[A2.Polyline = 4] = "Polyline", A2[A2.Triangle = 5] = "Triangle", A2[A2.TriMesh = 6] = "TriMesh", A2[A2.HeightField = 7] = "HeightField", A2[A2.Compound = 8] = "Compound", A2[A2.ConvexPolygon = 9] = "ConvexPolygon", A2[A2.RoundCuboid = 10] = "RoundCuboid", A2[A2.RoundTriangle = 11] = "RoundTriangle", A2[A2.RoundConvexPolygon = 12] = "RoundConvexPolygon", A2[A2.HalfSpace = 13] = "HalfSpace", A2[A2.Voxels = 14] = "Voxels";
})(oI || (oI = {})), (function(A2) {
  A2[A2.ORIENTED = 1] = "ORIENTED", A2[A2.DEFORMABLE = 2] = "DEFORMABLE";
})(wI || (wI = {})), (function(A2) {
  A2[A2.FIX_INTERNAL_EDGES = 1] = "FIX_INTERNAL_EDGES";
})(SI || (SI = {})), (function(A2) {
  A2[A2.DELETE_BAD_TOPOLOGY_TRIANGLES = 4] = "DELETE_BAD_TOPOLOGY_TRIANGLES", A2[A2.ORIENTED = 8] = "ORIENTED", A2[A2.MERGE_DUPLICATE_VERTICES = 16] = "MERGE_DUPLICATE_VERTICES", A2[A2.DELETE_DEGENERATE_TRIANGLES = 32] = "DELETE_DEGENERATE_TRIANGLES", A2[A2.DELETE_DUPLICATE_TRIANGLES = 64] = "DELETE_DUPLICATE_TRIANGLES", A2[A2.FIX_INTERNAL_EDGES = 144] = "FIX_INTERNAL_EDGES", A2[A2.DEFORMABLE = 256] = "DEFORMABLE", A2[A2.FIX_INTERNAL_EDGES_TWO_SIDED = 656] = "FIX_INTERNAL_EDGES_TWO_SIDED";
})(hI || (hI = {}));
var jI = class extends VI {
  constructor(A2) {
    super(), this.type = oI.Ball, this.radius = A2;
  }
  intoRaw() {
    return t.ball(this.radius);
  }
};
var mI = class extends VI {
  constructor(A2) {
    super(), this.type = oI.HalfSpace, this.normal = A2;
  }
  intoRaw() {
    let A2 = BI.intoRaw(this.normal), I2 = t.halfspace(A2);
    return A2.free(), I2;
  }
};
var zI = class extends VI {
  constructor(A2, I2) {
    super(), this.type = oI.Cuboid, this.halfExtents = BI.new(A2, I2);
  }
  intoRaw() {
    return t.cuboid(this.halfExtents.x, this.halfExtents.y);
  }
};
var uI = class extends VI {
  constructor(A2, I2, g2) {
    super(), this.type = oI.RoundCuboid, this.halfExtents = BI.new(A2, I2), this.borderRadius = g2;
  }
  intoRaw() {
    return t.roundCuboid(this.halfExtents.x, this.halfExtents.y, this.borderRadius);
  }
};
var vI = class extends VI {
  constructor(A2, I2) {
    super(), this.type = oI.Capsule, this.halfHeight = A2, this.radius = I2;
  }
  intoRaw() {
    return t.capsule(this.halfHeight, this.radius);
  }
};
var _I = class extends VI {
  constructor(A2, I2) {
    super(), this.type = oI.Segment, this.a = A2, this.b = I2;
  }
  intoRaw() {
    let A2 = BI.intoRaw(this.a), I2 = BI.intoRaw(this.b), g2 = t.segment(A2, I2);
    return A2.free(), I2.free(), g2;
  }
};
var $I = class extends VI {
  constructor(A2, I2, g2) {
    super(), this.type = oI.Triangle, this.a = A2, this.b = I2, this.c = g2;
  }
  intoRaw() {
    let A2 = BI.intoRaw(this.a), I2 = BI.intoRaw(this.b), g2 = BI.intoRaw(this.c), C2 = t.triangle(A2, I2, g2);
    return A2.free(), I2.free(), g2.free(), C2;
  }
};
var Ag = class extends VI {
  constructor(A2, I2, g2, C2) {
    super(), this.type = oI.RoundTriangle, this.a = A2, this.b = I2, this.c = g2, this.borderRadius = C2;
  }
  intoRaw() {
    let A2 = BI.intoRaw(this.a), I2 = BI.intoRaw(this.b), g2 = BI.intoRaw(this.c), C2 = t.roundTriangle(A2, I2, g2, this.borderRadius);
    return A2.free(), I2.free(), g2.free(), C2;
  }
};
var Ig = class extends VI {
  constructor(A2, I2, g2) {
    super(), this.type = oI.Polyline, this.vertices = A2, this.indices = null != I2 ? I2 : new Uint32Array(0), this.flags = null != g2 ? g2 : 0;
  }
  intoRaw() {
    return t.polyline(this.vertices, this.indices, this.flags);
  }
};
var gg = class extends VI {
  constructor(A2, I2) {
    super(), this.type = oI.Voxels, this.data = A2, this.voxelSize = I2;
  }
  intoRaw() {
    let A2, I2 = BI.intoRaw(this.voxelSize);
    return A2 = this.data instanceof Int32Array ? t.voxels(I2, this.data) : t.voxelsFromPoints(I2, this.data), I2.free(), A2;
  }
};
var Cg = class _Cg extends VI {
  constructor(A2, I2, g2, C2) {
    if (super(), this.type = oI.Compound, A2.length !== I2.length || A2.length !== g2.length) throw new Error("shapes, positions, and rotations arrays must have the same length");
    if (0 === A2.length) throw new Error("a compound shape must contain at least one shape");
    if (A2.some(((A3) => A3.type === oI.Compound))) throw new Error("nested compound shapes are not allowed");
    this.shapes = A2, this.positions = I2, this.rotations = g2, this.flags = null != C2 ? C2 : 0;
  }
  static fromRawShape(A2) {
    try {
      const I2 = A2.compoundLen();
      if (null == I2) throw new Error("Expected a raw compound shape.");
      const g2 = new Array(I2), C2 = new Array(I2), Q2 = new Array(I2);
      for (let B2 = 0; B2 < I2; B2++) g2[B2] = VI.fromRawShape(A2.compoundShape(B2)), C2[B2] = BI.fromRaw(A2.compoundTranslation(B2)), Q2[B2] = EI.fromRaw(A2.compoundRotation(B2));
      return new _Cg(g2, C2, Q2, A2.compoundFlags());
    } finally {
      A2.free();
    }
  }
  intoRaw() {
    const A2 = this.shapes.map(((A3) => A3.intoRaw())), I2 = new Float32Array(2 * this.positions.length);
    this.positions.forEach(((A3, g3) => {
      I2[2 * g3] = A3.x, I2[2 * g3 + 1] = A3.y;
    }));
    const g2 = new Float32Array(this.rotations.length);
    return this.rotations.forEach(((A3, I3) => {
      g2[I3] = A3;
    })), t.compound(A2, I2, g2, this.flags);
  }
};
var Qg = class extends VI {
  constructor(A2, I2, g2) {
    super(), this.type = oI.TriMesh, this.vertices = A2, this.indices = I2, this.flags = g2;
  }
  intoRaw() {
    return t.trimesh(this.vertices, this.indices, this.flags);
  }
};
var Bg = class extends VI {
  constructor(A2, I2) {
    super(), this.type = oI.ConvexPolygon, this.vertices = A2, this.skipConvexHullComputation = !!I2;
  }
  intoRaw() {
    return this.skipConvexHullComputation ? t.convexPolyline(this.vertices) : t.convexHull(this.vertices);
  }
};
var Eg = class extends VI {
  constructor(A2, I2, g2) {
    super(), this.type = oI.RoundConvexPolygon, this.vertices = A2, this.borderRadius = I2, this.skipConvexHullComputation = !!g2;
  }
  intoRaw() {
    return this.skipConvexHullComputation ? t.roundConvexPolyline(this.vertices, this.borderRadius) : t.roundConvexHull(this.vertices, this.borderRadius);
  }
};
var ig = class extends VI {
  constructor(A2, I2) {
    super(), this.type = oI.HeightField, this.heights = A2, this.scale = I2;
  }
  intoRaw() {
    let A2 = BI.intoRaw(this.scale), I2 = t.heightfield(this.heights, A2);
    return A2.free(), I2;
  }
};
var Dg = class {
  constructor(A2) {
    this.raw = A2 || new U();
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  step(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2, h2) {
    let y2 = BI.intoRaw(A2);
    S2 ? this.raw.stepWithEvents(y2, I2.raw, g2.raw, C2.raw, Q2.raw, B2.raw, E2.raw, i2.raw, D2.raw, o2.raw, w2.raw, S2.raw, h2, h2 ? h2.filterContactPair : null, h2 ? h2.filterIntersectionPair : null) : this.raw.step(y2, I2.raw, g2.raw, C2.raw, Q2.raw, B2.raw, E2.raw, i2.raw, D2.raw, o2.raw, w2.raw), y2.free();
  }
};
var og = class {
  constructor(A2) {
    this.raw = A2 || new H();
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  serializeAll(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2) {
    let w2 = BI.intoRaw(A2);
    const S2 = this.raw.serializeAll(w2, I2.raw, g2.raw, C2.raw, Q2.raw, B2.raw, E2.raw, i2.raw, D2.raw, o2.raw);
    return w2.free(), S2;
  }
  deserializeAll(A2) {
    return Ng.fromRaw(this.raw.deserializeAll(A2));
  }
};
var wg = class {
  constructor(A2, I2) {
    this.vertices = A2, this.colors = I2;
  }
};
var Sg = class {
  constructor(A2) {
    this.raw = A2 || new D();
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0, this.vertices = void 0, this.colors = void 0;
  }
  render(A2, I2, g2, C2, Q2, B2, E2, i2) {
    this.raw.render(A2.raw, I2.raw, g2.raw, C2.raw, Q2.raw, B2.raw, E2, I2.castClosure(i2)), this.vertices = this.raw.vertices(), this.colors = this.raw.colors();
  }
};
var hg = class {
};
var yg = class {
  constructor(A2, I2, C2, Q2, B2, E2) {
    this.params = I2, this.bodies = B2, this.colliders = E2, this.broadPhase = C2, this.narrowPhase = Q2, this.raw = new K(A2), this.rawCharacterCollision = new g(), this._applyImpulsesToDynamicBodies = false, this._characterMass = null;
  }
  free() {
    this.raw && (this.raw.free(), this.rawCharacterCollision.free()), this.raw = void 0, this.rawCharacterCollision = void 0;
  }
  up() {
    return this.raw.up();
  }
  setUp(A2) {
    let I2 = BI.intoRaw(A2);
    return this.raw.setUp(I2);
  }
  applyImpulsesToDynamicBodies() {
    return this._applyImpulsesToDynamicBodies;
  }
  setApplyImpulsesToDynamicBodies(A2) {
    this._applyImpulsesToDynamicBodies = A2;
  }
  characterMass() {
    return this._characterMass;
  }
  setCharacterMass(A2) {
    this._characterMass = A2;
  }
  offset() {
    return this.raw.offset();
  }
  setOffset(A2) {
    this.raw.setOffset(A2);
  }
  normalNudgeFactor() {
    return this.raw.normalNudgeFactor();
  }
  setNormalNudgeFactor(A2) {
    this.raw.setNormalNudgeFactor(A2);
  }
  slideEnabled() {
    return this.raw.slideEnabled();
  }
  setSlideEnabled(A2) {
    this.raw.setSlideEnabled(A2);
  }
  autostepMaxHeight() {
    return this.raw.autostepMaxHeight();
  }
  autostepMinWidth() {
    return this.raw.autostepMinWidth();
  }
  autostepIncludesDynamicBodies() {
    return this.raw.autostepIncludesDynamicBodies();
  }
  autostepEnabled() {
    return this.raw.autostepEnabled();
  }
  enableAutostep(A2, I2, g2) {
    this.raw.enableAutostep(A2, I2, g2);
  }
  disableAutostep() {
    return this.raw.disableAutostep();
  }
  maxSlopeClimbAngle() {
    return this.raw.maxSlopeClimbAngle();
  }
  setMaxSlopeClimbAngle(A2) {
    this.raw.setMaxSlopeClimbAngle(A2);
  }
  minSlopeSlideAngle() {
    return this.raw.minSlopeSlideAngle();
  }
  setMinSlopeSlideAngle(A2) {
    this.raw.setMinSlopeSlideAngle(A2);
  }
  snapToGroundDistance() {
    return this.raw.snapToGroundDistance();
  }
  enableSnapToGround(A2) {
    this.raw.enableSnapToGround(A2);
  }
  disableSnapToGround() {
    this.raw.disableSnapToGround();
  }
  snapToGroundEnabled() {
    return this.raw.snapToGroundEnabled();
  }
  computeColliderMovement(A2, I2, g2, C2, Q2) {
    let B2 = BI.intoRaw(I2);
    this.raw.computeColliderMovement(this.params.dt, this.broadPhase.raw, this.narrowPhase.raw, this.bodies.raw, this.colliders.raw, A2.handle, B2, this._applyImpulsesToDynamicBodies, this._characterMass, g2, C2, this.colliders.castClosure(Q2)), B2.free();
  }
  computedMovement(A2) {
    return this.raw.computedMovement(CI), BI.fromBuffer(CI, A2);
  }
  computedGrounded() {
    return this.raw.computedGrounded();
  }
  numComputedCollisions() {
    return this.raw.numComputedCollisions();
  }
  computedCollision(A2, I2) {
    if (this.raw.computedCollision(A2, this.rawCharacterCollision)) {
      let A3 = this.rawCharacterCollision;
      return I2 = null != I2 ? I2 : new hg(), A3.translationDeltaApplied(CI), I2.translationDeltaApplied = BI.fromBuffer(CI, I2.translationDeltaApplied), A3.translationDeltaRemaining(CI), I2.translationDeltaRemaining = BI.fromBuffer(CI, I2.translationDeltaRemaining), I2.toi = A3.toi(), A3.worldWitness1(CI), I2.witness1 = BI.fromBuffer(CI, I2.witness1), A3.worldWitness2(CI), I2.witness2 = BI.fromBuffer(CI, I2.witness2), A3.worldNormal1(CI), I2.normal1 = BI.fromBuffer(CI, I2.normal1), A3.worldNormal2(CI), I2.normal2 = BI.fromBuffer(CI, I2.normal2), I2.collider = this.colliders.get(A3.handle()), I2;
    }
    return null;
  }
};
!(function(A2) {
  A2[A2.None = 0] = "None", A2[A2.LinX = 1] = "LinX", A2[A2.LinY = 2] = "LinY", A2[A2.LinZ = 4] = "LinZ", A2[A2.AngZ = 32] = "AngZ", A2[A2.AllLin = 3] = "AllLin", A2[A2.AllAng = 32] = "AllAng", A2[A2.All = 35] = "All";
})(yI || (yI = {}));
var Gg = class {
  constructor(A2, I2, g2, C2, Q2, B2) {
    this.params = A2, this.bodies = I2, this.raw = new k(g2, C2, Q2, B2);
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  setKp(A2, I2) {
    this.raw.set_kp(A2, I2);
  }
  setKi(A2, I2) {
    this.raw.set_kp(A2, I2);
  }
  setKd(A2, I2) {
    this.raw.set_kp(A2, I2);
  }
  setAxes(A2) {
    this.raw.set_axes_mask(A2);
  }
  resetIntegrals() {
    this.raw.reset_integrals();
  }
  applyLinearCorrection(A2, I2, g2) {
    let C2 = BI.intoRaw(I2), Q2 = BI.intoRaw(g2);
    this.raw.apply_linear_correction(this.params.dt, this.bodies.raw, A2.handle, C2, Q2), C2.free(), Q2.free();
  }
  applyAngularCorrection(A2, I2, g2) {
    this.raw.apply_angular_correction(this.params.dt, this.bodies.raw, A2.handle, I2, g2);
  }
  linearCorrection(A2, I2, g2, C2) {
    let Q2 = BI.intoRaw(I2), B2 = BI.intoRaw(g2);
    return this.raw.linear_correction(this.params.dt, this.bodies.raw, A2.handle, Q2, B2, CI), Q2.free(), B2.free(), BI.fromBuffer(CI, C2);
  }
  angularCorrection(A2, I2, g2) {
    return this.raw.angular_correction(this.params.dt, this.bodies.raw, A2.handle, I2, g2);
  }
};
var Ng = class _Ng {
  constructor(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2, h2, y2) {
    this.gravity = A2, this.integrationParameters = new Lg(I2), this.islands = new Wg(g2), this.broadPhase = new ZI(C2), this.narrowPhase = new PI(Q2), this.bodies = new dI(B2), this.colliders = new Ug(E2), this.impulseJoints = new ng(D2), this.multibodyJoints = new Zg(o2), this.softBodies = new Xg(i2), this.ccdSolver = new Pg(w2), this.physicsPipeline = new Dg(S2), this.serializationPipeline = new og(h2), this.debugRenderPipeline = new Sg(y2), this.characterControllers = /* @__PURE__ */ new Set(), this.pidControllers = /* @__PURE__ */ new Set(), this.impulseJoints.finalizeDeserialization(this.bodies), this.bodies.finalizeDeserialization(this.colliders), this.colliders.finalizeDeserialization(this.bodies), this.softBodies.finalizeDeserialization(this.bodies, this.colliders);
  }
  free() {
    this.integrationParameters.free(), this.islands.free(), this.broadPhase.free(), this.narrowPhase.free(), this.bodies.free(), this.colliders.free(), this.impulseJoints.free(), this.multibodyJoints.free(), this.softBodies.free(), this.ccdSolver.free(), this.physicsPipeline.free(), this.serializationPipeline.free(), this.debugRenderPipeline.free(), this.characterControllers.forEach(((A2) => A2.free())), this.pidControllers.forEach(((A2) => A2.free())), this.integrationParameters = void 0, this.islands = void 0, this.broadPhase = void 0, this.narrowPhase = void 0, this.bodies = void 0, this.colliders = void 0, this.ccdSolver = void 0, this.impulseJoints = void 0, this.multibodyJoints = void 0, this.softBodies = void 0, this.physicsPipeline = void 0, this.serializationPipeline = void 0, this.debugRenderPipeline = void 0, this.characterControllers = void 0, this.pidControllers = void 0;
  }
  static fromRaw(A2) {
    return A2 ? new _Ng(BI.fromRaw(A2.takeGravity()), A2.takeIntegrationParameters(), A2.takeIslandManager(), A2.takeBroadPhase(), A2.takeNarrowPhase(), A2.takeBodies(), A2.takeColliders(), A2.takeSoftBodies(), A2.takeImpulseJoints(), A2.takeMultibodyJoints()) : null;
  }
  takeSnapshot() {
    return this.serializationPipeline.serializeAll(this.gravity, this.integrationParameters, this.islands, this.broadPhase, this.narrowPhase, this.bodies, this.colliders, this.softBodies, this.impulseJoints, this.multibodyJoints);
  }
  static restoreSnapshot(A2) {
    return new og().deserializeAll(A2);
  }
  debugRender(A2, I2) {
    return this.debugRenderPipeline.render(this.bodies, this.colliders, this.softBodies, this.impulseJoints, this.multibodyJoints, this.narrowPhase, A2, I2), new wg(this.debugRenderPipeline.vertices, this.debugRenderPipeline.colors);
  }
  step(A2, I2) {
    this.physicsPipeline.step(this.gravity, this.integrationParameters, this.islands, this.broadPhase, this.narrowPhase, this.bodies, this.colliders, this.softBodies, this.impulseJoints, this.multibodyJoints, this.ccdSolver, A2, I2), this.mapNewSoftBodies();
  }
  mapNewSoftBodies() {
    this.softBodies.mapNewSoftBodies(this.bodies, this.colliders), this.bodies.mapNewBodies(this.colliders), this.colliders.mapNewColliders(this.bodies), this.bodies.unmapRemovedBodies(), this.colliders.unmapRemovedColliders(), this.impulseJoints.unmapRemovedJoints(), this.multibodyJoints.unmapRemovedJoints();
  }
  propagateModifiedBodyPositionsToColliders() {
    this.bodies.raw.propagateModifiedBodyPositionsToColliders(this.colliders.raw);
  }
  get timestep() {
    return this.integrationParameters.dt;
  }
  set timestep(A2) {
    this.integrationParameters.dt = A2;
  }
  get lengthUnit() {
    return this.integrationParameters.lengthUnit;
  }
  set lengthUnit(A2) {
    this.integrationParameters.lengthUnit = A2;
  }
  get numSolverIterations() {
    return this.integrationParameters.numSolverIterations;
  }
  set numSolverIterations(A2) {
    this.integrationParameters.numSolverIterations = A2;
  }
  get numInternalPgsIterations() {
    return this.integrationParameters.numInternalPgsIterations;
  }
  set numInternalPgsIterations(A2) {
    this.integrationParameters.numInternalPgsIterations = A2;
  }
  get maxCcdSubsteps() {
    return this.integrationParameters.maxCcdSubsteps;
  }
  set maxCcdSubsteps(A2) {
    this.integrationParameters.maxCcdSubsteps = A2;
  }
  createRigidBody(A2) {
    return this.bodies.createRigidBody(this.colliders, A2);
  }
  createCharacterController(A2) {
    let I2 = new yg(A2, this.integrationParameters, this.broadPhase, this.narrowPhase, this.bodies, this.colliders);
    return this.characterControllers.add(I2), I2;
  }
  removeCharacterController(A2) {
    this.characterControllers.delete(A2), A2.free();
  }
  createPidController(A2, I2, g2, C2) {
    let Q2 = new Gg(this.integrationParameters, this.bodies, A2, I2, g2, C2);
    return this.pidControllers.add(Q2), Q2;
  }
  removePidController(A2) {
    this.pidControllers.delete(A2), A2.free();
  }
  createCollider(A2, I2) {
    let g2 = I2 ? I2.handle : void 0;
    return this.colliders.createCollider(this.bodies, A2, g2);
  }
  createSoftBody(A2) {
    return this.softBodies.createSoftBody(this.bodies, this.colliders, A2);
  }
  createDeformableCollider(A2, I2, g2) {
    return this.colliders.createDeformableCollider(this.bodies, this.softBodies, A2, I2, g2.handle);
  }
  addSoftBodyCluster(A2, I2) {
    return this.softBodies.addCluster(A2.handle, I2, this.bodies, this.colliders);
  }
  removeSoftBodyCluster(A2, I2) {
    return this.softBodies.removeCluster(A2.handle, I2, this.islands, this.bodies, this.colliders, this.impulseJoints, this.multibodyJoints);
  }
  tearSoftBody(A2, I2, g2) {
    return this.softBodies.tear(A2.handle, I2, g2, this.islands, this.bodies, this.colliders, this.impulseJoints, this.multibodyJoints);
  }
  cutSoftBody(A2, I2) {
    return this.softBodies.cut(A2.handle, I2, this.islands, this.bodies, this.colliders, this.impulseJoints, this.multibodyJoints);
  }
  wakeUpSoftBody(A2, I2) {
    this.softBodies.wakeUp(A2.handle, this.bodies, I2);
  }
  createImpulseJoint(A2, I2, g2, C2) {
    return this.impulseJoints.createJoint(this.bodies, A2, I2.handle, g2.handle, C2);
  }
  createMultibodyJoint(A2, I2, g2, C2) {
    return this.multibodyJoints.createJoint(A2, I2.handle, g2.handle, C2);
  }
  getRigidBody(A2) {
    return this.bodies.get(A2);
  }
  getCollider(A2) {
    return this.colliders.get(A2);
  }
  getImpulseJoint(A2) {
    return this.impulseJoints.get(A2);
  }
  getMultibodyJoint(A2) {
    return this.multibodyJoints.get(A2);
  }
  getSoftBody(A2) {
    return this.softBodies.get(A2);
  }
  removeRigidBody(A2) {
    this.bodies && this.bodies.remove(A2.handle, this.islands, this.colliders, this.softBodies, this.impulseJoints, this.multibodyJoints);
  }
  removeSoftBody(A2) {
    this.softBodies && this.softBodies.remove(A2.handle, this.islands, this.bodies, this.colliders, this.impulseJoints, this.multibodyJoints);
  }
  removeCollider(A2, I2) {
    this.colliders && this.colliders.remove(A2.handle, this.islands, this.bodies, this.softBodies, I2);
  }
  removeImpulseJoint(A2, I2) {
    this.impulseJoints && this.impulseJoints.remove(A2.handle, I2);
  }
  removeMultibodyJoint(A2, I2) {
    this.impulseJoints && this.multibodyJoints.remove(A2.handle, I2);
  }
  forEachCollider(A2) {
    this.colliders.forEach(A2);
  }
  forEachRigidBody(A2) {
    this.bodies.forEach(A2);
  }
  forEachActiveRigidBody(A2) {
    this.bodies.forEachActiveRigidBody(this.islands, A2);
  }
  forEachSoftBody(A2) {
    this.softBodies.forEach(A2);
  }
  castRay(A2, I2, g2, C2, Q2, B2, E2, i2) {
    return this.broadPhase.castRay(this.narrowPhase, this.bodies, this.colliders, A2, I2, g2, C2, Q2, B2 ? B2.handle : null, E2 ? E2.handle : null, this.colliders.castClosure(i2));
  }
  castRayAndGetNormal(A2, I2, g2, C2, Q2, B2, E2, i2) {
    return this.broadPhase.castRayAndGetNormal(this.narrowPhase, this.bodies, this.colliders, A2, I2, g2, C2, Q2, B2 ? B2.handle : null, E2 ? E2.handle : null, this.colliders.castClosure(i2));
  }
  intersectionsWithRay(A2, I2, g2, C2, Q2, B2, E2, i2, D2) {
    this.broadPhase.intersectionsWithRay(this.narrowPhase, this.bodies, this.colliders, A2, I2, g2, C2, Q2, B2, E2 ? E2.handle : null, i2 ? i2.handle : null, this.colliders.castClosure(D2));
  }
  intersectionWithShape(A2, I2, g2, C2, Q2, B2, E2, i2) {
    let D2 = this.broadPhase.intersectionWithShape(this.narrowPhase, this.bodies, this.colliders, A2, I2, g2, C2, Q2, B2 ? B2.handle : null, E2 ? E2.handle : null, this.colliders.castClosure(i2));
    return null != D2 ? this.colliders.get(D2) : null;
  }
  projectPoint(A2, I2, g2, C2, Q2, B2, E2) {
    return this.broadPhase.projectPoint(this.narrowPhase, this.bodies, this.colliders, A2, I2, g2, C2, Q2 ? Q2.handle : null, B2 ? B2.handle : null, this.colliders.castClosure(E2));
  }
  projectPointAndGetFeature(A2, I2, g2, C2, Q2, B2) {
    return this.broadPhase.projectPointAndGetFeature(this.narrowPhase, this.bodies, this.colliders, A2, I2, g2, C2 ? C2.handle : null, Q2 ? Q2.handle : null, this.colliders.castClosure(B2));
  }
  intersectionsWithPoint(A2, I2, g2, C2, Q2, B2, E2) {
    this.broadPhase.intersectionsWithPoint(this.narrowPhase, this.bodies, this.colliders, A2, this.colliders.castClosure(I2), g2, C2, Q2 ? Q2.handle : null, B2 ? B2.handle : null, this.colliders.castClosure(E2));
  }
  castShape(A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2, w2, S2) {
    return this.broadPhase.castShape(this.narrowPhase, this.bodies, this.colliders, A2, I2, g2, C2, Q2, B2, E2, i2, D2, o2 ? o2.handle : null, w2 ? w2.handle : null, this.colliders.castClosure(S2));
  }
  intersectionsWithShape(A2, I2, g2, C2, Q2, B2, E2, i2, D2) {
    this.broadPhase.intersectionsWithShape(this.narrowPhase, this.bodies, this.colliders, A2, I2, g2, this.colliders.castClosure(C2), Q2, B2, E2 ? E2.handle : null, i2 ? i2.handle : null, this.colliders.castClosure(D2));
  }
  collidersWithAabbIntersectingAabb(A2, I2, g2) {
    this.broadPhase.collidersWithAabbIntersectingAabb(this.narrowPhase, this.bodies, this.colliders, A2, I2, this.colliders.castClosure(g2));
  }
  contactPairsWith(A2, I2) {
    this.narrowPhase.contactPairsWith(A2.handle, this.colliders.castClosure(I2));
  }
  intersectionPairsWith(A2, I2) {
    this.narrowPhase.intersectionPairsWith(A2.handle, this.colliders.castClosure(I2));
  }
  contactPair(A2, I2, g2) {
    this.narrowPhase.contactPair(A2.handle, I2.handle, this.bodies, g2);
  }
  intersectionPair(A2, I2) {
    return this.narrowPhase.intersectionPair(A2.handle, I2.handle);
  }
  set profilerEnabled(A2) {
    this.physicsPipeline.raw.set_profiler_enabled(A2);
  }
  get profilerEnabled() {
    return this.physicsPipeline.raw.is_profiler_enabled();
  }
  timingStep() {
    return this.physicsPipeline.raw.timing_step();
  }
  timingCollisionDetection() {
    return this.physicsPipeline.raw.timing_collision_detection();
  }
  timingBroadPhase() {
    return this.physicsPipeline.raw.timing_broad_phase();
  }
  timingNarrowPhase() {
    return this.physicsPipeline.raw.timing_narrow_phase();
  }
  timingSolver() {
    return this.physicsPipeline.raw.timing_solver();
  }
  timingVelocityAssembly() {
    return this.physicsPipeline.raw.timing_velocity_assembly();
  }
  timingVelocityResolution() {
    return this.physicsPipeline.raw.timing_velocity_resolution();
  }
  timingVelocityUpdate() {
    return this.physicsPipeline.raw.timing_velocity_update();
  }
  timingVelocityWriteback() {
    return this.physicsPipeline.raw.timing_velocity_writeback();
  }
  timingCcd() {
    return this.physicsPipeline.raw.timing_ccd();
  }
  timingCcdToiComputation() {
    return this.physicsPipeline.raw.timing_ccd_toi_computation();
  }
  timingCcdBroadPhase() {
    return this.physicsPipeline.raw.timing_ccd_broad_phase();
  }
  timingCcdNarrowPhase() {
    return this.physicsPipeline.raw.timing_ccd_narrow_phase();
  }
  timingCcdSolver() {
    return this.physicsPipeline.raw.timing_ccd_solver();
  }
  timingIslandConstruction() {
    return this.physicsPipeline.raw.timing_island_construction();
  }
  timingUserChanges() {
    return this.physicsPipeline.raw.timing_user_changes();
  }
};
!(function(A2) {
  A2[A2.NONE = 0] = "NONE", A2[A2.COLLISION_EVENTS = 1] = "COLLISION_EVENTS", A2[A2.CONTACT_FORCE_EVENTS = 2] = "CONTACT_FORCE_EVENTS";
})(GI || (GI = {}));
var Fg = class {
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  collider1() {
    return this.raw.collider1();
  }
  collider2() {
    return this.raw.collider2();
  }
  totalForce(A2) {
    return this.raw.total_force(CI), BI.fromBuffer(CI, A2);
  }
  totalForceMagnitude() {
    return this.raw.total_force_magnitude();
  }
  maxForceDirection(A2) {
    return this.raw.max_force_direction(CI), BI.fromBuffer(CI, A2);
  }
  maxForceMagnitude() {
    return this.raw.max_force_magnitude();
  }
};
var Kg = class {
  constructor(A2, I2) {
    this.raw = I2 || new w(A2);
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  drainCollisionEvents(A2) {
    this.raw.drainCollisionEvents(A2);
  }
  drainContactForceEvents(A2) {
    let I2 = new Fg();
    this.raw.drainContactForceEvents(((g2) => {
      I2.raw = g2, A2(I2), I2.free();
    }));
  }
  drainSoftBodyTearEvents(A2) {
    let I2 = new Yg();
    this.raw.drainSoftBodyTearEvents(((g2) => {
      I2.raw = g2, A2(I2), I2.free();
    }));
  }
  clear() {
    this.raw.clear();
  }
};
!(function(A2) {
  A2[A2.NONE = 0] = "NONE", A2[A2.FILTER_CONTACT_PAIRS = 1] = "FILTER_CONTACT_PAIRS", A2[A2.FILTER_INTERSECTION_PAIRS = 2] = "FILTER_INTERSECTION_PAIRS";
})(NI || (NI = {})), (function(A2) {
  A2[A2.EMPTY = 0] = "EMPTY", A2[A2.COMPUTE_IMPULSE = 1] = "COMPUTE_IMPULSE";
})(FI || (FI = {})), (function(A2) {
  A2[A2.EXCLUDE_FIXED = 1] = "EXCLUDE_FIXED", A2[A2.EXCLUDE_KINEMATIC = 2] = "EXCLUDE_KINEMATIC", A2[A2.EXCLUDE_DYNAMIC = 4] = "EXCLUDE_DYNAMIC", A2[A2.EXCLUDE_SENSORS = 8] = "EXCLUDE_SENSORS", A2[A2.EXCLUDE_SOLIDS = 16] = "EXCLUDE_SOLIDS", A2[A2.ONLY_DYNAMIC = 3] = "ONLY_DYNAMIC", A2[A2.ONLY_KINEMATIC = 5] = "ONLY_KINEMATIC", A2[A2.ONLY_FIXED = 6] = "ONLY_FIXED";
})(KI || (KI = {})), (function(A2) {
  A2[A2.DYNAMIC_DYNAMIC = 1] = "DYNAMIC_DYNAMIC", A2[A2.DYNAMIC_KINEMATIC = 12] = "DYNAMIC_KINEMATIC", A2[A2.DYNAMIC_FIXED = 2] = "DYNAMIC_FIXED", A2[A2.KINEMATIC_KINEMATIC = 52224] = "KINEMATIC_KINEMATIC", A2[A2.KINEMATIC_FIXED = 8704] = "KINEMATIC_FIXED", A2[A2.FIXED_FIXED = 32] = "FIXED_FIXED", A2[A2.DEFAULT = 15] = "DEFAULT", A2[A2.ALL = 60943] = "ALL";
})(sI || (sI = {}));
var sg = class {
  constructor(A2, I2, g2, C2) {
    this.colliderSet = A2, this.handle = I2, this._parent = g2, this._shape = C2;
  }
  finalizeDeserialization(A2) {
    null != this.handle && (this._parent = A2.get(this.colliderSet.raw.coParent(this.handle)));
  }
  ensureShapeIsCached() {
    this._shape || (this._shape = VI.fromRaw(this.colliderSet.raw, this.handle));
  }
  get shape() {
    return this.ensureShapeIsCached(), this._shape;
  }
  clearShapeCache() {
    this._shape = null;
  }
  isValid() {
    return this.colliderSet.raw.contains(this.handle);
  }
  translation(A2) {
    return this.colliderSet.raw.coTranslation(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  translationWrtParent(A2) {
    return this.colliderSet.raw.coTranslationWrtParent(this.handle, CI) ? BI.fromBuffer(CI, A2) : null;
  }
  rotation() {
    return this.colliderSet.raw.coRotation(this.handle);
  }
  rotationWrtParent() {
    const A2 = this.colliderSet.raw.coRotationWrtParent(this.handle);
    return isNaN(A2) ? null : A2;
  }
  isSensor() {
    return this.colliderSet.raw.coIsSensor(this.handle);
  }
  setSensor(A2) {
    this.colliderSet.raw.coSetSensor(this.handle, A2);
  }
  setShape(A2) {
    let I2 = A2.intoRaw();
    this.colliderSet.raw.coSetShape(this.handle, I2), I2.free(), this._shape = A2;
  }
  setEnabled(A2) {
    this.colliderSet.raw.coSetEnabled(this.handle, A2);
  }
  isEnabled() {
    return this.colliderSet.raw.coIsEnabled(this.handle);
  }
  setRestitution(A2) {
    this.colliderSet.raw.coSetRestitution(this.handle, A2);
  }
  setFriction(A2) {
    this.colliderSet.raw.coSetFriction(this.handle, A2);
  }
  frictionCombineRule() {
    return this.colliderSet.raw.coFrictionCombineRule(this.handle);
  }
  setFrictionCombineRule(A2) {
    this.colliderSet.raw.coSetFrictionCombineRule(this.handle, A2);
  }
  restitutionCombineRule() {
    return this.colliderSet.raw.coRestitutionCombineRule(this.handle);
  }
  setRestitutionCombineRule(A2) {
    this.colliderSet.raw.coSetRestitutionCombineRule(this.handle, A2);
  }
  setCollisionGroups(A2) {
    this.colliderSet.raw.coSetCollisionGroups(this.handle, A2);
  }
  setSolverGroups(A2) {
    this.colliderSet.raw.coSetSolverGroups(this.handle, A2);
  }
  contactSkin() {
    return this.colliderSet.raw.coContactSkin(this.handle);
  }
  setContactSkin(A2) {
    return this.colliderSet.raw.coSetContactSkin(this.handle, A2);
  }
  activeHooks() {
    return this.colliderSet.raw.coActiveHooks(this.handle);
  }
  setActiveHooks(A2) {
    this.colliderSet.raw.coSetActiveHooks(this.handle, A2);
  }
  activeEvents() {
    return this.colliderSet.raw.coActiveEvents(this.handle);
  }
  setActiveEvents(A2) {
    this.colliderSet.raw.coSetActiveEvents(this.handle, A2);
  }
  activeCollisionTypes() {
    return this.colliderSet.raw.coActiveCollisionTypes(this.handle);
  }
  setContactForceEventThreshold(A2) {
    return this.colliderSet.raw.coSetContactForceEventThreshold(this.handle, A2);
  }
  contactForceEventThreshold() {
    return this.colliderSet.raw.coContactForceEventThreshold(this.handle);
  }
  setActiveCollisionTypes(A2) {
    this.colliderSet.raw.coSetActiveCollisionTypes(this.handle, A2);
  }
  setDensity(A2) {
    this.colliderSet.raw.coSetDensity(this.handle, A2);
  }
  setMass(A2) {
    this.colliderSet.raw.coSetMass(this.handle, A2);
  }
  setMassProperties(A2, I2, g2) {
    let C2 = BI.intoRaw(I2);
    this.colliderSet.raw.coSetMassProperties(this.handle, A2, C2, g2), C2.free();
  }
  setTranslation(A2) {
    this.colliderSet.raw.coSetTranslation(this.handle, A2.x, A2.y);
  }
  setTranslationWrtParent(A2) {
    this.colliderSet.raw.coSetTranslationWrtParent(this.handle, A2.x, A2.y);
  }
  setRotation(A2) {
    this.colliderSet.raw.coSetRotation(this.handle, A2);
  }
  setRotationWrtParent(A2) {
    this.colliderSet.raw.coSetRotationWrtParent(this.handle, A2);
  }
  shapeType() {
    return this.colliderSet.raw.coShapeType(this.handle);
  }
  halfExtents(A2) {
    return this.colliderSet.raw.coHalfExtents(this.handle, CI) ? BI.fromBuffer(CI, A2) : null;
  }
  setHalfExtents(A2) {
    const I2 = BI.intoRaw(A2);
    this.colliderSet.raw.coSetHalfExtents(this.handle, I2);
  }
  radius() {
    return this.colliderSet.raw.coRadius(this.handle);
  }
  setRadius(A2) {
    this.colliderSet.raw.coSetRadius(this.handle, A2);
  }
  roundRadius() {
    return this.colliderSet.raw.coRoundRadius(this.handle);
  }
  setRoundRadius(A2) {
    this.colliderSet.raw.coSetRoundRadius(this.handle, A2);
  }
  halfHeight() {
    return this.colliderSet.raw.coHalfHeight(this.handle);
  }
  setHalfHeight(A2) {
    this.colliderSet.raw.coSetHalfHeight(this.handle, A2);
  }
  setVoxel(A2, I2, g2) {
    this.colliderSet.raw.coSetVoxel(this.handle, A2, I2, g2), this._shape = null;
  }
  propagateVoxelChange(A2, I2, g2, C2, Q2) {
    this.colliderSet.raw.coPropagateVoxelChange(this.handle, A2.handle, I2, g2, C2, Q2), this._shape = null;
  }
  combineVoxelStates(A2, I2, g2) {
    this.colliderSet.raw.coCombineVoxelStates(this.handle, A2.handle, I2, g2), this._shape = null;
  }
  vertices() {
    return this.colliderSet.raw.coVertices(this.handle);
  }
  indices() {
    return this.colliderSet.raw.coIndices(this.handle);
  }
  heightfieldHeights() {
    return this.colliderSet.raw.coHeightfieldHeights(this.handle);
  }
  heightfieldScale(A2) {
    return this.colliderSet.raw.coHeightfieldScale(this.handle, CI) ? BI.fromBuffer(CI, A2) : null;
  }
  parent() {
    return this._parent;
  }
  softBody() {
    let A2 = this.colliderSet.raw.coSoftBody(this.handle);
    return void 0 === A2 ? null : A2;
  }
  isDeformable() {
    return this.colliderSet.raw.coIsDeformable(this.handle);
  }
  friction() {
    return this.colliderSet.raw.coFriction(this.handle);
  }
  restitution() {
    return this.colliderSet.raw.coRestitution(this.handle);
  }
  density() {
    return this.colliderSet.raw.coDensity(this.handle);
  }
  mass() {
    return this.colliderSet.raw.coMass(this.handle);
  }
  volume() {
    return this.colliderSet.raw.coVolume(this.handle);
  }
  collisionGroups() {
    return this.colliderSet.raw.coCollisionGroups(this.handle);
  }
  solverGroups() {
    return this.colliderSet.raw.coSolverGroups(this.handle);
  }
  containsPoint(A2) {
    let I2 = BI.intoRaw(A2), g2 = this.colliderSet.raw.coContainsPoint(this.handle, I2);
    return I2.free(), g2;
  }
  projectPoint(A2, I2, g2) {
    let C2 = BI.intoRaw(A2), Q2 = xI.fromBuffer(this.colliderSet.raw.coProjectPoint(this.handle, C2, I2), g2);
    return C2.free(), Q2;
  }
  intersectsRay(A2, I2) {
    let g2 = BI.intoRaw(A2.origin), C2 = BI.intoRaw(A2.dir), Q2 = this.colliderSet.raw.coIntersectsRay(this.handle, g2, C2, I2);
    return g2.free(), C2.free(), Q2;
  }
  castShape(A2, I2, g2, C2, Q2, B2, E2, i2, D2) {
    let o2 = BI.intoRaw(A2), w2 = BI.intoRaw(g2), S2 = EI.intoRaw(C2), h2 = BI.intoRaw(Q2), y2 = I2.intoRaw();
    const G2 = this.colliderSet.raw.coCastShape(this.handle, o2, y2, w2, S2, h2, B2, E2, i2);
    let N2 = null;
    return G2 && (G2.getComponents(CI), N2 = OI.fromBuffer(null, CI, D2), G2.free()), o2.free(), w2.free(), S2.free(), h2.free(), y2.free(), N2;
  }
  castCollider(A2, I2, g2, C2, Q2, B2, E2) {
    let i2 = BI.intoRaw(A2), D2 = BI.intoRaw(g2);
    const o2 = this.colliderSet.raw.coCastCollider(this.handle, i2, I2.handle, D2, C2, Q2, B2);
    let w2 = null;
    if (o2) {
      const A3 = o2.colliderHandle();
      o2.getComponents(CI), w2 = fI.fromBuffer(this.colliderSet.get(A3), CI, E2), o2.free();
    }
    return i2.free(), D2.free(), w2;
  }
  intersectsShape(A2, I2, g2) {
    let C2 = BI.intoRaw(I2), Q2 = EI.intoRaw(g2), B2 = A2.intoRaw(), E2 = this.colliderSet.raw.coIntersectsShape(this.handle, B2, C2, Q2);
    return C2.free(), Q2.free(), B2.free(), E2;
  }
  contactShape(A2, I2, g2, C2, Q2) {
    let B2 = BI.intoRaw(I2), E2 = EI.intoRaw(g2), i2 = A2.intoRaw(), D2 = XI.fromBuffer(this.colliderSet.raw.coContactShape(this.handle, i2, B2, E2, C2), Q2);
    return B2.free(), E2.free(), i2.free(), D2;
  }
  contactCollider(A2, I2, g2) {
    return XI.fromBuffer(this.colliderSet.raw.coContactCollider(this.handle, A2.handle, I2), g2);
  }
  castRay(A2, I2, g2) {
    let C2 = BI.intoRaw(A2.origin), Q2 = BI.intoRaw(A2.dir), B2 = this.colliderSet.raw.coCastRay(this.handle, C2, Q2, I2, g2);
    return C2.free(), Q2.free(), B2;
  }
  castRayAndGetNormal(A2, I2, g2, C2) {
    let Q2 = BI.intoRaw(A2.origin), B2 = BI.intoRaw(A2.dir), E2 = pI.fromBuffer(this.colliderSet.raw.coCastRayAndGetNormal(this.handle, Q2, B2, I2, g2), C2);
    return Q2.free(), B2.free(), E2;
  }
};
!(function(A2) {
  A2[A2.Density = 0] = "Density", A2[A2.Mass = 1] = "Mass", A2[A2.MassProps = 2] = "MassProps";
})(MI || (MI = {}));
var Mg = class _Mg {
  constructor(A2) {
    this.enabled = true, this.shape = A2, this.massPropsMode = MI.Density, this.density = 1, this.friction = 0.5, this.restitution = 0, this.rotation = EI.identity(), this.translation = BI.zeros(), this.isSensor = false, this.collisionGroups = 4294967295, this.solverGroups = 4294967295, this.frictionCombineRule = HI.Average, this.restitutionCombineRule = HI.Average, this.activeCollisionTypes = sI.DEFAULT, this.activeEvents = GI.NONE, this.activeHooks = NI.NONE, this.mass = 0, this.centerOfMass = BI.zeros(), this.contactForceEventThreshold = 0, this.contactSkin = 0, this.principalAngularInertia = 0, this.rotationsEnabled = true;
  }
  static ball(A2) {
    const I2 = new jI(A2);
    return new _Mg(I2);
  }
  static capsule(A2, I2) {
    const g2 = new vI(A2, I2);
    return new _Mg(g2);
  }
  static segment(A2, I2) {
    const g2 = new _I(A2, I2);
    return new _Mg(g2);
  }
  static triangle(A2, I2, g2) {
    const C2 = new $I(A2, I2, g2);
    return new _Mg(C2);
  }
  static roundTriangle(A2, I2, g2, C2) {
    const Q2 = new Ag(A2, I2, g2, C2);
    return new _Mg(Q2);
  }
  static polyline(A2, I2, g2) {
    const C2 = new Ig(A2, I2, g2);
    return new _Mg(C2);
  }
  static voxels(A2, I2) {
    const g2 = new gg(A2, I2);
    return new _Mg(g2);
  }
  static trimesh(A2, I2, g2) {
    const C2 = new Qg(A2, I2, g2);
    return new _Mg(C2);
  }
  static cuboid(A2, I2) {
    const g2 = new zI(A2, I2);
    return new _Mg(g2);
  }
  static roundCuboid(A2, I2, g2) {
    const C2 = new uI(A2, I2, g2);
    return new _Mg(C2);
  }
  static halfspace(A2) {
    const I2 = new mI(A2);
    return new _Mg(I2);
  }
  static heightfield(A2, I2) {
    const g2 = new ig(A2, I2);
    return new _Mg(g2);
  }
  static convexHull(A2) {
    const I2 = new Bg(A2, false);
    return new _Mg(I2);
  }
  static convexPolyline(A2) {
    const I2 = new Bg(A2, true);
    return new _Mg(I2);
  }
  static roundConvexHull(A2, I2) {
    const g2 = new Eg(A2, I2, false);
    return new _Mg(g2);
  }
  static roundConvexPolyline(A2, I2) {
    const g2 = new Eg(A2, I2, true);
    return new _Mg(g2);
  }
  static compound(A2, I2, g2, C2) {
    const Q2 = new Cg(A2, I2, g2, C2);
    return new _Mg(Q2);
  }
  static convexDecomposition(A2, I2, g2, C2) {
    let Q2;
    const B2 = null != C2 ? C2 : 0;
    if (g2) {
      const C3 = new b();
      void 0 !== g2.alpha && (C3.alpha = g2.alpha), void 0 !== g2.beta && (C3.beta = g2.beta), void 0 !== g2.concavity && (C3.concavity = g2.concavity), void 0 !== g2.planeDownsampling && (C3.plane_downsampling = g2.planeDownsampling), void 0 !== g2.convexHullDownsampling && (C3.convex_hull_downsampling = g2.convexHullDownsampling), void 0 !== g2.maxConvexHulls && (C3.max_convex_hulls = g2.maxConvexHulls), void 0 !== g2.resolution && (C3.resolution = g2.resolution), void 0 !== g2.convexHullApproximation && (C3.convex_hull_approximation = g2.convexHullApproximation), Q2 = t.convexDecompositionWithParams(A2, I2, C3, B2), C3.free();
    } else Q2 = t.convexDecomposition(A2, I2, B2);
    if (!Q2) return null;
    const E2 = VI.fromRawShape(Q2);
    return new _Mg(E2);
  }
  setTranslation(A2, I2) {
    if ("number" != typeof A2 || "number" != typeof I2) throw TypeError("The translation components must be numbers.");
    return this.translation = { x: A2, y: I2 }, this;
  }
  setRotation(A2) {
    return this.rotation = A2, this;
  }
  setSensor(A2) {
    return this.isSensor = A2, this;
  }
  setEnabled(A2) {
    return this.enabled = A2, this;
  }
  setContactSkin(A2) {
    return this.contactSkin = A2, this;
  }
  setDensity(A2) {
    return this.massPropsMode = MI.Density, this.density = A2, this;
  }
  setMass(A2) {
    return this.massPropsMode = MI.Mass, this.mass = A2, this;
  }
  setMassProperties(A2, I2, g2) {
    return this.massPropsMode = MI.MassProps, this.mass = A2, BI.copy(this.centerOfMass, I2), this.principalAngularInertia = g2, this;
  }
  setRestitution(A2) {
    return this.restitution = A2, this;
  }
  setFriction(A2) {
    return this.friction = A2, this;
  }
  setFrictionCombineRule(A2) {
    return this.frictionCombineRule = A2, this;
  }
  setRestitutionCombineRule(A2) {
    return this.restitutionCombineRule = A2, this;
  }
  setCollisionGroups(A2) {
    return this.collisionGroups = A2, this;
  }
  setSolverGroups(A2) {
    return this.solverGroups = A2, this;
  }
  setActiveHooks(A2) {
    return this.activeHooks = A2, this;
  }
  setActiveEvents(A2) {
    return this.activeEvents = A2, this;
  }
  setActiveCollisionTypes(A2) {
    return this.activeCollisionTypes = A2, this;
  }
  setContactForceEventThreshold(A2) {
    return this.contactForceEventThreshold = A2, this;
  }
};
var Ug = class {
  constructor(A2) {
    this.raw = A2 || new C(), this.map = new rI(), A2 && A2.forEachColliderHandle(((A3) => {
      this.map.set(A3, new sg(this, A3, null));
    }));
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0, this.map && this.map.clear(), this.map = void 0;
  }
  castClosure(A2) {
    return (I2) => A2 ? A2(this.get(I2)) : void 0;
  }
  finalizeDeserialization(A2) {
    this.map.forEach(((I2) => I2.finalizeDeserialization(A2)));
  }
  createCollider(A2, I2, g2) {
    let C2 = null != g2 && null != g2;
    if (C2 && isNaN(g2)) throw Error("Cannot create a collider with a parent rigid-body handle that is not a number.");
    let Q2 = I2.shape.intoRaw(), B2 = BI.intoRaw(I2.translation), E2 = EI.intoRaw(I2.rotation), i2 = BI.intoRaw(I2.centerOfMass), D2 = this.raw.createCollider(I2.enabled, Q2, B2, E2, I2.massPropsMode, I2.mass, i2, I2.principalAngularInertia, I2.density, I2.friction, I2.restitution, I2.frictionCombineRule, I2.restitutionCombineRule, I2.isSensor, I2.collisionGroups, I2.solverGroups, I2.activeCollisionTypes, I2.activeHooks, I2.activeEvents, I2.contactForceEventThreshold, I2.contactSkin, C2, C2 ? g2 : 0, A2.raw);
    Q2.free(), B2.free(), E2.free(), i2.free();
    let o2 = C2 ? A2.get(g2) : null, w2 = new sg(this, D2, o2, I2.shape);
    return this.map.set(D2, w2), w2;
  }
  createDeformableCollider(A2, I2, g2, C2, Q2) {
    let B2 = g2.shape.intoRaw(), E2 = BI.intoRaw(g2.translation), i2 = EI.intoRaw(g2.rotation), D2 = BI.intoRaw(g2.centerOfMass), o2 = this.raw.createDeformableCollider(g2.enabled, B2, E2, i2, g2.massPropsMode, g2.mass, D2, g2.principalAngularInertia, g2.density, g2.friction, g2.restitution, g2.frictionCombineRule, g2.restitutionCombineRule, g2.isSensor, g2.collisionGroups, g2.solverGroups, g2.activeCollisionTypes, g2.activeHooks, g2.activeEvents, g2.contactForceEventThreshold, g2.contactSkin, C2.rawMode(), C2.particles, C2.eps, C2.selfContacts, Q2, A2.raw, I2.raw);
    if (B2.free(), E2.free(), i2.free(), D2.free(), void 0 === o2) return null;
    let w2 = A2.get(Q2), S2 = new sg(this, o2, w2, g2.shape);
    return this.map.set(o2, S2), S2;
  }
  mapNewColliders(A2) {
    this.raw.forEachColliderHandle(((I2) => {
      if (!this.map.get(I2)) {
        let g2 = this.raw.coParent(I2), C2 = void 0 === g2 ? null : A2.get(g2);
        this.map.set(I2, new sg(this, I2, C2));
      }
    }));
  }
  unmapRemovedColliders() {
    for (let A2 of this.map.getAll()) this.raw.contains(A2.handle) || this.map.delete(A2.handle);
  }
  remove(A2, I2, g2, C2, Q2) {
    this.raw.remove(A2, I2.raw, g2.raw, C2.raw, Q2), this.unmap(A2);
  }
  unmap(A2) {
    this.map.delete(A2);
  }
  get(A2) {
    return this.map.get(A2);
  }
  len() {
    return this.map.len();
  }
  contains(A2) {
    return null != this.get(A2);
  }
  forEach(A2) {
    this.map.forEach(A2);
  }
  getAll() {
    return this.map.getAll();
  }
};
!(function(A2) {
  A2[A2.Volume = 0] = "Volume", A2[A2.Corotational = 1] = "Corotational", A2[A2.NeoHookean = 2] = "NeoHookean";
})(UI || (UI = {})), (function(A2) {
  A2[A2.Both = 0] = "Both", A2[A2.Compression = 1] = "Compression", A2[A2.Tension = 2] = "Tension";
})(kI || (kI = {})), (function(A2) {
  A2[A2.Constraints = 0] = "Constraints", A2[A2.Fem = 1] = "Fem";
})(RI || (RI = {})), (function(A2) {
  A2[A2.Keep = 0] = "Keep", A2[A2.StandDown = 1] = "StandDown", A2[A2.AlongNormal = 2] = "AlongNormal";
})(JI || (JI = {}));
var kg = class _kg {
  constructor() {
    _kg.copyFromRaw(this, new x(), true);
  }
  static fromRaw(A2) {
    let I2 = new _kg();
    return _kg.copyFromRaw(I2, A2, true), I2;
  }
  static copyFromRaw(A2, I2, g2) {
    A2.authoredVelocityMargin = I2.authoredVelocityMargin, A2.edgeSpeculation = I2.edgeSpeculation, A2.invertedCellDetection = I2.invertedCellDetection, A2.selfCrossingDetection = I2.selfCrossingDetection, A2.detectionMotionGating = I2.detectionMotionGating, A2.crossBodyDetection = I2.crossBodyDetection, A2.selfStandDown = I2.selfStandDown, A2.crossBodyExpelGate = I2.crossBodyExpelGate, A2.edgeStandDown = I2.edgeStandDown, A2.crossingRepulsion = I2.crossingRepulsion, A2.crossingRepulsionGuide = I2.crossingRepulsionGuide, A2.crossingRepulsionSelfGuide = I2.crossingRepulsionSelfGuide, A2.overlapConstraints = I2.overlapConstraints, A2.overlapRigid = I2.overlapRigid, A2.overlapSkipSelfTangled = I2.overlapSkipSelfTangled, A2.overlapEdgeStandDown = I2.overlapEdgeStandDown, A2.overlapSkinVolume = I2.overlapSkinVolume, A2.overlapSelfRegions = I2.overlapSelfRegions, A2.overlapNormalPush = I2.overlapNormalPush, A2.overlapMultiVolume = I2.overlapMultiVolume, A2.recoveryPace = I2.recoveryPace, A2.overlapConstraintPace = I2.overlapConstraintPace, A2.overlapKeptDepth = I2.overlapKeptDepth, A2.overlapProgressMargin = I2.overlapProgressMargin, A2.overlapSplit = I2.overlapSplit, A2.overlapPatience = I2.overlapPatience, A2.overlapPatchConstraints = I2.overlapPatchConstraints, g2 && I2.free();
  }
  intoRaw() {
    let A2 = new x();
    return A2.authoredVelocityMargin = this.authoredVelocityMargin, A2.edgeSpeculation = this.edgeSpeculation, A2.invertedCellDetection = this.invertedCellDetection, A2.selfCrossingDetection = this.selfCrossingDetection, A2.detectionMotionGating = this.detectionMotionGating, A2.crossBodyDetection = this.crossBodyDetection, A2.selfStandDown = this.selfStandDown, A2.crossBodyExpelGate = this.crossBodyExpelGate, A2.edgeStandDown = this.edgeStandDown, A2.crossingRepulsion = this.crossingRepulsion, A2.crossingRepulsionGuide = this.crossingRepulsionGuide, A2.crossingRepulsionSelfGuide = this.crossingRepulsionSelfGuide, A2.overlapConstraints = this.overlapConstraints, A2.overlapRigid = this.overlapRigid, A2.overlapSkipSelfTangled = this.overlapSkipSelfTangled, A2.overlapEdgeStandDown = this.overlapEdgeStandDown, A2.overlapSkinVolume = this.overlapSkinVolume, A2.overlapSelfRegions = this.overlapSelfRegions, A2.overlapNormalPush = this.overlapNormalPush, A2.overlapMultiVolume = this.overlapMultiVolume, A2.recoveryPace = this.recoveryPace, A2.overlapConstraintPace = this.overlapConstraintPace, A2.overlapKeptDepth = this.overlapKeptDepth, A2.overlapProgressMargin = this.overlapProgressMargin, A2.overlapSplit = this.overlapSplit, A2.overlapPatience = this.overlapPatience, A2.overlapPatchConstraints = this.overlapPatchConstraints, A2;
  }
};
!(function(A2) {
  A2[A2.Direct = 0] = "Direct", A2[A2.DirectByPosition = 1] = "DirectByPosition", A2[A2.Skinned = 2] = "Skinned";
})(aI || (aI = {}));
var Rg = class _Rg {
  constructor(A2) {
    this.mode = A2, this.particles = new Uint32Array(0), this.eps = 0, this.selfContacts = false;
  }
  static direct(A2) {
    let I2 = new _Rg(aI.Direct);
    return I2.particles = Uint32Array.from(A2), I2;
  }
  static directByPosition(A2) {
    let I2 = new _Rg(aI.DirectByPosition);
    return I2.eps = A2, I2;
  }
  static skinned() {
    return new _Rg(aI.Skinned);
  }
  setSelfContacts(A2) {
    return this.selfContacts = A2, this;
  }
  rawMode() {
    return this.mode;
  }
};
var Jg = class _Jg {
  constructor() {
    _Jg.copyFromRaw(this, new p(), true);
  }
  static uniform(A2, I2) {
    let g2 = new _Jg(), C2 = p.uniform(A2, I2);
    return _Jg.copyFromRaw(g2, C2, true), g2;
  }
  static fromRaw(A2) {
    let I2 = new _Jg();
    return _Jg.copyFromRaw(I2, A2, true), I2;
  }
  static copyFromRaw(A2, I2, g2) {
    var C2, Q2, B2;
    A2.edgeSoftness = { naturalFrequency: I2.edgeFrequency, dampingRatio: I2.edgeDampingRatio }, A2.bendSoftness = { naturalFrequency: I2.bendFrequency, dampingRatio: I2.bendDampingRatio }, A2.volumeSoftness = { naturalFrequency: I2.volumeFrequency, dampingRatio: I2.volumeDampingRatio }, A2.shapeMatchingSoftness = { naturalFrequency: I2.shapeMatchingFrequency, dampingRatio: I2.shapeMatchingDampingRatio }, A2.youngModulus = I2.youngModulus, A2.poissonRatio = I2.poissonRatio, A2.elasticDampingRatio = I2.elasticDampingRatio, A2.plasticYield = I2.plasticYield, A2.plasticCreep = I2.plasticCreep, A2.plasticMax = I2.plasticMax, A2.deformationDamping = I2.deformationDamping, A2.edgePlasticYield = I2.edgePlasticYield, A2.edgePlasticCreep = I2.edgePlasticCreep, A2.edgePlasticMax = I2.edgePlasticMax, A2.edgePlasticFlow = I2.edgePlasticFlow, A2.tearStrain = null !== (C2 = I2.tearStrain) && void 0 !== C2 ? C2 : null, A2.tearForce = null !== (Q2 = I2.tearForce) && void 0 !== Q2 ? Q2 : null, A2.tearSmoothing = I2.tearSmoothing, A2.interiorStrength = I2.interiorStrength, A2.maxTearsPerStep = I2.maxTearsPerStep, A2.minPiece = null !== (B2 = I2.minPiece) && void 0 !== B2 ? B2 : null, g2 && I2.free();
  }
  intoRaw() {
    var A2, I2, g2;
    let C2 = new p();
    return C2.edgeFrequency = this.edgeSoftness.naturalFrequency, C2.edgeDampingRatio = this.edgeSoftness.dampingRatio, C2.bendFrequency = this.bendSoftness.naturalFrequency, C2.bendDampingRatio = this.bendSoftness.dampingRatio, C2.volumeFrequency = this.volumeSoftness.naturalFrequency, C2.volumeDampingRatio = this.volumeSoftness.dampingRatio, C2.shapeMatchingFrequency = this.shapeMatchingSoftness.naturalFrequency, C2.shapeMatchingDampingRatio = this.shapeMatchingSoftness.dampingRatio, C2.youngModulus = this.youngModulus, C2.poissonRatio = this.poissonRatio, C2.elasticDampingRatio = this.elasticDampingRatio, C2.plasticYield = this.plasticYield, C2.plasticCreep = this.plasticCreep, C2.plasticMax = this.plasticMax, C2.deformationDamping = this.deformationDamping, C2.edgePlasticYield = this.edgePlasticYield, C2.edgePlasticCreep = this.edgePlasticCreep, C2.edgePlasticMax = this.edgePlasticMax, C2.edgePlasticFlow = this.edgePlasticFlow, C2.tearStrain = null !== (A2 = this.tearStrain) && void 0 !== A2 ? A2 : void 0, C2.tearForce = null !== (I2 = this.tearForce) && void 0 !== I2 ? I2 : void 0, C2.tearSmoothing = this.tearSmoothing, C2.interiorStrength = this.interiorStrength, C2.maxTearsPerStep = this.maxTearsPerStep, C2.minPiece = null !== (g2 = this.minPiece) && void 0 !== g2 ? g2 : void 0, C2;
  }
};
var ag = class {
  constructor(A2, I2, g2, C2) {
    this.rawSet = A2, this.bodies = I2, this.colliders = g2, this.handle = C2;
  }
  finalizeDeserialization(A2, I2) {
    this.bodies = A2, this.colliders = I2;
  }
  isValid() {
    return this.rawSet.contains(this.handle);
  }
  topologyVersion() {
    return this.rawSet.sbTopologyVersion(this.handle);
  }
  numParticles() {
    return this.rawSet.sbNumParticles(this.handle);
  }
  particlePosition(A2, I2) {
    return this.rawSet.sbParticlePosition(this.handle, A2, CI), BI.fromBuffer(CI, I2);
  }
  particlePositions() {
    return this.rawSet.sbParticlePositions(this.handle);
  }
  particleVelocity(A2, I2) {
    return this.rawSet.sbParticleVelocity(this.handle, A2, CI), BI.fromBuffer(CI, I2);
  }
  particleVelocities() {
    return this.rawSet.sbParticleVelocities(this.handle);
  }
  particleRestPosition(A2, I2) {
    return this.rawSet.sbParticleRestPosition(this.handle, A2, CI), BI.fromBuffer(CI, I2);
  }
  particleMass(A2) {
    return this.rawSet.sbParticleMass(this.handle, A2);
  }
  isParticlePinned(A2) {
    return this.rawSet.sbIsParticlePinned(this.handle, A2);
  }
  isParticleOnSurface(A2) {
    return this.rawSet.sbIsParticleOnSurface(this.handle, A2);
  }
  isParticleDamaged(A2) {
    return this.rawSet.sbIsParticleDamaged(this.handle, A2);
  }
  setParticlePosition(A2, I2) {
    let g2 = BI.intoRaw(I2);
    this.rawSet.sbSetParticlePosition(this.handle, A2, g2), g2.free();
  }
  setParticleVelocity(A2, I2) {
    let g2 = BI.intoRaw(I2);
    this.rawSet.sbSetParticleVelocity(this.handle, A2, g2), g2.free();
  }
  setParticleKinematicTarget(A2, I2) {
    let g2 = BI.intoRaw(I2);
    this.rawSet.sbSetParticleKinematicTarget(this.handle, A2, g2), g2.free();
  }
  setParticlePinned(A2, I2) {
    this.rawSet.sbSetParticlePinned(this.handle, A2, I2);
  }
  attachParticle(A2, I2) {
    this.rawSet.sbAttachParticle(this.handle, A2, I2.handle, this.bodies.raw);
  }
  detachParticle(A2) {
    return this.rawSet.sbDetachParticle(this.handle, A2);
  }
  numAttachments() {
    return this.rawSet.sbNumAttachments(this.handle);
  }
  attachmentParticle(A2) {
    return this.rawSet.sbAttachmentParticle(this.handle, A2);
  }
  attachmentBody(A2) {
    return this.bodies.get(this.rawSet.sbAttachmentBody(this.handle, A2));
  }
  numEdges() {
    return this.rawSet.sbNumEdges(this.handle);
  }
  edges() {
    return this.rawSet.sbEdges(this.handle);
  }
  edgeRestLength(A2) {
    return this.rawSet.sbEdgeRestLength(this.handle, A2);
  }
  isEdgeBend(A2) {
    return this.rawSet.sbEdgeIsBend(this.handle, A2);
  }
  edgeImpulse(A2) {
    return this.rawSet.sbEdgeImpulse(this.handle, A2);
  }
  edgeStress(A2) {
    return this.rawSet.sbEdgeStress(this.handle, A2);
  }
  edgePlasticStrain(A2) {
    return this.rawSet.sbEdgePlasticStrain(this.handle, A2);
  }
  edgeTearResistance(A2) {
    return this.rawSet.sbEdgeTearResistance(this.handle, A2);
  }
  numCells() {
    return this.rawSet.sbNumCells(this.handle);
  }
  cells() {
    return this.rawSet.sbCells(this.handle);
  }
  cellRestVolume(A2) {
    return this.rawSet.sbCellRestVolume(this.handle, A2);
  }
  cellStress(A2) {
    return this.rawSet.sbCellStress(this.handle, A2);
  }
  cellStiffnessScale(A2) {
    return this.rawSet.sbCellStiffnessScale(this.handle, A2);
  }
  cellTearResistance(A2) {
    return this.rawSet.sbCellTearResistance(this.handle, A2);
  }
  boundary() {
    return this.rawSet.sbBoundary(this.handle);
  }
  material() {
    return Jg.fromRaw(this.rawSet.sbMaterial(this.handle));
  }
  setMaterial(A2) {
    let I2 = A2.intoRaw();
    this.rawSet.sbSetMaterial(this.handle, I2), I2.free();
  }
  cellModel() {
    return this.rawSet.sbCellModel(this.handle);
  }
  solver() {
    return this.rawSet.sbSolver(this.handle);
  }
  setSolver(A2) {
    this.rawSet.sbSetSolver(this.handle, A2);
  }
  volumePreservationEnabled() {
    return this.rawSet.sbVolumePreservationEnabled(this.handle);
  }
  enableVolumePreservation(A2) {
    this.rawSet.sbEnableVolumePreservation(this.handle, A2);
  }
  restVolume() {
    return this.rawSet.sbRestVolume(this.handle);
  }
  volume() {
    return this.rawSet.sbVolume(this.handle);
  }
  volumeFactor() {
    return this.rawSet.sbVolumeFactor(this.handle);
  }
  setVolumeFactor(A2) {
    this.rawSet.sbSetVolumeFactor(this.handle, A2);
  }
  particleRadius() {
    return this.rawSet.sbParticleRadius(this.handle);
  }
  resetPlasticity() {
    this.rawSet.sbResetPlasticity(this.handle);
  }
  rootBody() {
    return this.bodies.get(this.rawSet.sbRootBody(this.handle));
  }
  origin() {
    let A2 = this.rawSet.sbOrigin(this.handle);
    return void 0 === A2 ? null : A2;
  }
  pieces() {
    return Array.from(this.rawSet.sbPieces(this.handle));
  }
  centerOfMass(A2) {
    return this.rawSet.sbCenterOfMass(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  mass() {
    return this.rawSet.sbMass(this.handle);
  }
  isSleeping() {
    return this.rawSet.sbIsSleeping(this.handle);
  }
  wakeUp() {
    this.rawSet.sbWakeUp(this.handle);
  }
  isEnabled() {
    return this.rawSet.sbIsEnabled(this.handle);
  }
  setEnabled(A2) {
    this.rawSet.sbSetEnabled(this.handle, A2);
  }
  setAdditionalPgsIterations(A2) {
    this.rawSet.sbSetAdditionalPgsIterations(this.handle, A2);
  }
  linearDamping() {
    return this.rawSet.sbLinearDamping(this.handle);
  }
  gravityScale() {
    return this.rawSet.sbGravityScale(this.handle);
  }
  addForce(A2, I2) {
    let g2 = BI.intoRaw(A2);
    this.rawSet.sbAddForce(this.handle, g2, I2), g2.free();
  }
  addParticleForce(A2, I2, g2) {
    let C2 = BI.intoRaw(I2);
    this.rawSet.sbAddParticleForce(this.handle, A2, C2, g2), C2.free();
  }
  resetForces(A2) {
    this.rawSet.sbResetForces(this.handle, A2);
  }
  applyImpulse(A2, I2) {
    let g2 = BI.intoRaw(A2);
    this.rawSet.sbApplyImpulse(this.handle, g2, I2), g2.free();
  }
  applyParticleImpulse(A2, I2, g2) {
    let C2 = BI.intoRaw(I2);
    this.rawSet.sbApplyParticleImpulse(this.handle, A2, C2, g2), C2.free();
  }
  applyImpulseAtPoint(A2, I2, g2, C2) {
    let Q2 = BI.intoRaw(A2), B2 = BI.intoRaw(I2);
    this.rawSet.sbApplyImpulseAtPoint(this.handle, Q2, B2, g2, C2), Q2.free(), B2.free();
  }
  applyRadialImpulse(A2, I2, g2, C2) {
    let Q2 = BI.intoRaw(A2);
    this.rawSet.sbApplyRadialImpulse(this.handle, Q2, I2, g2, C2), Q2.free();
  }
  tearEdge(A2) {
    this.rawSet.sbTearEdge(this.handle, A2);
  }
  tearCell(A2) {
    this.rawSet.sbTearCell(this.handle, A2);
  }
  hasPendingTears() {
    return this.rawSet.sbHasPendingTears(this.handle);
  }
  numClusters() {
    return this.rawSet.sbNumClusters(this.handle);
  }
  isClusterLive(A2) {
    return this.rawSet.sbIsClusterLive(this.handle, A2);
  }
  clusterProxy(A2) {
    let I2 = this.rawSet.sbClusterProxy(this.handle, A2);
    return void 0 === I2 ? null : this.bodies.get(I2);
  }
  clusterParticles(A2) {
    return this.rawSet.sbClusterParticles(this.handle, A2);
  }
  clusterShapeMatchingEnabled(A2) {
    return this.rawSet.sbClusterShapeMatchingEnabled(this.handle, A2);
  }
  enableClusterShapeMatching(A2, I2) {
    this.rawSet.sbEnableClusterShapeMatching(this.handle, A2, I2);
  }
  setClusterStiffnessScale(A2, I2) {
    this.rawSet.sbSetClusterStiffnessScale(this.handle, A2, I2);
  }
  setClusterEdgeSoftness(A2, I2) {
    this.rawSet.sbSetClusterEdgeSoftness(this.handle, A2, I2 ? I2.naturalFrequency : void 0, I2 ? I2.dampingRatio : void 0);
  }
  setClusterTearResistance(A2, I2) {
    this.rawSet.sbSetClusterTearResistance(this.handle, A2, I2);
  }
  setClusterPinned(A2, I2) {
    this.rawSet.sbSetClusterPinned(this.handle, A2, I2);
  }
  setClusterKinematicTarget(A2, I2, g2) {
    let C2 = BI.intoRaw(I2), Q2 = EI.intoRaw(g2);
    this.rawSet.sbSetClusterKinematicTarget(this.handle, A2, C2, Q2), C2.free(), Q2.free();
  }
  numMeshes() {
    return this.rawSet.sbNumMeshes(this.handle);
  }
  meshCluster(A2) {
    let I2 = this.rawSet.sbMeshCluster(this.handle, A2);
    return void 0 === I2 ? null : I2;
  }
  meshCollider(A2) {
    let I2 = this.rawSet.sbMeshCollider(this.handle, A2);
    return void 0 === I2 ? null : this.colliders.get(I2);
  }
  isMeshSkinned(A2) {
    return this.rawSet.sbMeshIsSkinned(this.handle, A2);
  }
  meshCollisionEnabled(A2) {
    return this.rawSet.sbMeshCollisionEnabled(this.handle, A2);
  }
  isMeshOriented(A2) {
    return this.rawSet.sbMeshIsOriented(this.handle, A2);
  }
  meshVertices(A2) {
    return this.rawSet.sbMeshVertices(this.handle, A2);
  }
  meshIndices(A2) {
    return this.rawSet.sbMeshIndices(this.handle, A2);
  }
  meshOfCollider(A2) {
    let I2 = this.rawSet.sbMeshOfCollider(this.handle, A2.handle);
    return void 0 === I2 ? null : I2;
  }
};
var cg = class _cg {
  constructor(A2) {
    let I2 = A2 ? Float32Array.from(A2) : new Float32Array(0);
    this.generator = () => new e(I2), this.setters = [], this.material = null, this.softness = null, this.particleMass = 1, this.mass = null, this.masses = null, this.pinnedParticles = new Uint32Array(0), this.cellModel = UI.Volume, this.solver = RI.Constraints, this.volumePreservation = null, this.volumeFactor = 1, this.shapeMatching = null, this.selfContacts = false, this.oriented = null, this.particleRadius = null, this.surfaceCollider = Mg.ball(0.05), this.skinCollision = false, this.translation = null, this.linearDamping = 0, this.gravityScale = 1, this.additionalSolverIterations = 0, this.additionalPgsIterations = 3, this.canSleep = true, this.dominanceGroup = 0;
  }
  static withGenerator(A2) {
    let I2 = A2();
    if (!I2) return null;
    I2.free();
    let g2 = new _cg();
    return g2.generator = A2, g2;
  }
  static rope(A2, I2, g2) {
    return _cg.withGenerator((() => {
      let C2 = BI.intoRaw(A2), Q2 = BI.intoRaw(I2), B2 = e.rope(C2, Q2, g2);
      return C2.free(), Q2.free(), B2;
    }));
  }
  static volumetric(A2, I2, g2, C2 = false) {
    return _cg.withGenerator((() => e.volumetric(A2, I2, g2, C2)));
  }
  static polyline(A2, I2) {
    let g2 = null != I2 ? I2 : new Uint32Array(0);
    return _cg.withGenerator((() => e.polyline(A2, g2)));
  }
  static polygon(A2) {
    let I2 = Float32Array.from(A2);
    return _cg.withGenerator((() => e.polygon(I2)));
  }
  static disk(A2, I2, g2) {
    return _cg.withGenerator((() => {
      let C2 = BI.intoRaw(A2), Q2 = e.disk(C2, I2, g2);
      return C2.free(), Q2;
    }));
  }
  static grid(A2, I2, g2, C2) {
    return _cg.withGenerator((() => {
      let Q2 = BI.intoRaw(A2), B2 = BI.intoRaw(I2), E2 = e.grid(Q2, B2, g2, C2);
      return Q2.free(), B2.free(), E2;
    }));
  }
  setMaterial(A2) {
    return this.material = A2, this;
  }
  setSoftness(A2, I2) {
    return this.softness = { naturalFrequency: A2, dampingRatio: I2 }, this;
  }
  setParticleMass(A2) {
    return this.particleMass = A2, this.masses = null, this;
  }
  setMass(A2) {
    return this.mass = A2, this;
  }
  setMasses(A2) {
    return this.masses = Float32Array.from(A2), this;
  }
  setPinnedParticles(A2) {
    return this.pinnedParticles = Uint32Array.from(A2), this;
  }
  setEdges(A2) {
    let I2 = Uint32Array.from(A2);
    return this.setters.push(((A3) => A3.setEdges(I2))), this;
  }
  addEdges(A2) {
    let I2 = Uint32Array.from(A2);
    return this.setters.push(((A3) => A3.addEdges(I2))), this;
  }
  setBendEdges(A2) {
    let I2 = Uint32Array.from(A2);
    return this.setters.push(((A3) => A3.setBendEdges(I2))), this;
  }
  setTensionOnly() {
    return this.setters.push(((A2) => A2.setTensionOnly())), this;
  }
  setCells(A2) {
    let I2 = Uint32Array.from(A2);
    return this.setters.push(((A3) => A3.setCells(I2))), this;
  }
  setSurface(A2) {
    let I2 = Uint32Array.from(A2);
    return this.setters.push(((A3) => A3.setSurface(I2))), this;
  }
  setSkin(A2, I2) {
    let g2 = Float32Array.from(A2), C2 = Uint32Array.from(I2);
    return this.setters.push(((A3) => A3.setSkin(g2, C2))), this;
  }
  setSkinCollision(A2) {
    return this.skinCollision = A2, this;
  }
  setEdgeSoftness(A2, I2) {
    let g2 = Uint32Array.from(A2), C2 = Float32Array.from(I2.map(((A3) => A3.naturalFrequency))), Q2 = Float32Array.from(I2.map(((A3) => A3.dampingRatio)));
    return this.setters.push(((A3) => A3.setEdgeSoftness(g2, C2, Q2))), this;
  }
  setEdgeTearResistance(A2, I2) {
    let g2 = Uint32Array.from(A2), C2 = Float32Array.from(I2);
    return this.setters.push(((A3) => A3.setEdgeTearResistance(g2, C2))), this;
  }
  setCellModel(A2) {
    return this.cellModel = A2, this;
  }
  setSolver(A2) {
    return this.solver = A2, this;
  }
  setVolumePreservation(A2) {
    return this.volumePreservation = A2, this;
  }
  setVolumeFactor(A2) {
    return this.volumeFactor = A2, this.volumePreservation = true, this;
  }
  setShapeMatching(A2) {
    return this.shapeMatching = A2, this;
  }
  setSelfContacts(A2) {
    return this.selfContacts = A2, this;
  }
  setOriented(A2) {
    return this.oriented = A2, this;
  }
  setParticleRadius(A2) {
    return this.particleRadius = A2, this;
  }
  setSurfaceCollider(A2) {
    return this.surfaceCollider = A2, this;
  }
  setNoSurfaceCollider() {
    return this.surfaceCollider = null, this;
  }
  setTranslation(A2) {
    return this.translation = A2, this;
  }
  setLinearDamping(A2) {
    return this.linearDamping = A2, this;
  }
  setGravityScale(A2) {
    return this.gravityScale = A2, this;
  }
  setAdditionalSolverIterations(A2) {
    return this.additionalSolverIterations = A2, this;
  }
  setAdditionalPgsIterations(A2) {
    return this.additionalPgsIterations = A2, this;
  }
  setCanSleep(A2) {
    return this.canSleep = A2, this;
  }
  setDominanceGroup(A2) {
    return this.dominanceGroup = A2, this;
  }
  setUserData(A2) {
    return this.userData = A2, this;
  }
  append(A2) {
    return this.setters.push(((I2) => {
      let g2 = A2.intoRaw();
      I2.append(g2), g2.free();
    })), this;
  }
  intoRaw() {
    let A2 = this.generator();
    for (let I2 of this.setters) I2(A2);
    if (this.material) {
      let I2 = this.material.intoRaw();
      A2.setMaterial(I2), I2.free();
    }
    if (this.softness && A2.setSoftness(this.softness.naturalFrequency, this.softness.dampingRatio), this.masses ? A2.setMasses(this.masses) : A2.setParticleMass(this.particleMass), null !== this.mass && A2.setMass(this.mass), A2.setPinnedParticles(this.pinnedParticles), A2.setCellModel(this.cellModel), A2.setSolver(this.solver), null !== this.volumePreservation && A2.setVolumePreservation(this.volumePreservation), A2.setVolumeFactor(this.volumeFactor), null !== this.shapeMatching && A2.setShapeMatching(this.shapeMatching), A2.setSelfContacts(this.selfContacts), null !== this.oriented && A2.setOriented(this.oriented), null !== this.particleRadius && A2.setParticleRadius(this.particleRadius), A2.setSkinCollision(this.skinCollision), this.surfaceCollider) {
      let I2 = this.surfaceCollider;
      A2.setSurfaceCollider(I2.friction, I2.restitution, I2.frictionCombineRule, I2.restitutionCombineRule, I2.isSensor, I2.collisionGroups, I2.solverGroups, I2.activeCollisionTypes, I2.activeHooks, I2.activeEvents, I2.contactForceEventThreshold, I2.contactSkin);
    } else A2.setNoSurfaceCollider();
    if (this.translation) {
      let I2 = BI.intoRaw(this.translation);
      A2.translated(I2), I2.free();
    }
    return A2.setLinearDamping(this.linearDamping), A2.setGravityScale(this.gravityScale), A2.setAdditionalSolverIterations(this.additionalSolverIterations), A2.setAdditionalPgsIterations(this.additionalPgsIterations), A2.setCanSleep(this.canSleep), A2.setDominanceGroup(this.dominanceGroup), A2;
  }
  numParticles() {
    let A2 = this.intoRaw(), I2 = A2.numParticles();
    return A2.free(), I2;
  }
  particlePositions() {
    let A2 = this.intoRaw(), I2 = A2.particlePositions();
    return A2.free(), I2;
  }
};
var Yg = class {
  constructor(A2) {
    this.raw = A2;
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  softBody() {
    return this.raw.softBody();
  }
  tornEdges() {
    return this.raw.tornEdges();
  }
  tornCells() {
    return this.raw.tornCells();
  }
  removedEdges() {
    return this.raw.removedEdges();
  }
  splitParticles() {
    return this.raw.splitParticles();
  }
  insertedParticles() {
    return this.raw.insertedParticles();
  }
  seeds() {
    return this.raw.seeds();
  }
  numPieces() {
    return this.raw.numPieces();
  }
  pieceSoftBody(A2) {
    return this.raw.pieceSoftBody(A2);
  }
  pieceParticles(A2) {
    return this.raw.pieceParticles(A2);
  }
  pieceClusters(A2) {
    return this.raw.pieceClusters(A2);
  }
  numClusterSplits() {
    return this.raw.numClusterSplits();
  }
  clusterSplitSource(A2) {
    return this.raw.clusterSplitSource(A2);
  }
  clusterSplitSoftBody(A2) {
    return this.raw.clusterSplitSoftBody(A2);
  }
  clusterSplitCluster(A2) {
    return this.raw.clusterSplitCluster(A2);
  }
  clusterSplitProxy(A2) {
    return this.raw.clusterSplitProxy(A2);
  }
  clusterSplitKeepsProxy(A2) {
    return this.raw.clusterSplitKeepsProxy(A2);
  }
  numMovedJoints() {
    return this.raw.numMovedJoints();
  }
  movedJoint(A2) {
    return this.raw.movedJoint(A2);
  }
  movedJointFrom(A2) {
    return this.raw.movedJointFrom(A2);
  }
  movedJointTo(A2) {
    return this.raw.movedJointTo(A2);
  }
  particleDestination(A2) {
    let I2 = this.raw.particleDestinationBody(A2), g2 = this.raw.particleDestinationIndex(A2);
    return void 0 === I2 || void 0 === g2 ? null : { softBody: I2, particle: g2 };
  }
};
var Lg = class {
  constructor(A2) {
    this.raw = A2 || new y();
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  get dt() {
    return this.raw.dt;
  }
  get contact_erp() {
    return this.raw.contact_erp;
  }
  get lengthUnit() {
    return this.raw.lengthUnit;
  }
  get normalizedAllowedLinearError() {
    return this.raw.normalizedAllowedLinearError;
  }
  get normalizedPredictionDistance() {
    return this.raw.normalizedPredictionDistance;
  }
  get numSolverIterations() {
    return this.raw.numSolverIterations;
  }
  get numInternalPgsIterations() {
    return this.raw.numInternalPgsIterations;
  }
  get maxCcdSubsteps() {
    return this.raw.maxCcdSubsteps;
  }
  get softBodiesResweepStrain() {
    return this.raw.softBodiesResweepStrain;
  }
  get softBodiesMaxExtraSubsteps() {
    return this.raw.softBodiesMaxExtraSubsteps;
  }
  get softBodiesContactStiffening() {
    return this.raw.softBodiesContactStiffening;
  }
  get softBodiesRecovery() {
    return kg.fromRaw(this.raw.softBodiesRecovery);
  }
  get softBodiesFemLinearTolerance() {
    return this.raw.softBodiesFemLinearTolerance;
  }
  get softBodiesFemMaxLinearIterations() {
    return this.raw.softBodiesFemMaxLinearIterations;
  }
  get softBodiesFemMaxDenseDofs() {
    return this.raw.softBodiesFemMaxDenseDofs;
  }
  set dt(A2) {
    this.raw.dt = A2;
  }
  set softBodiesResweepStrain(A2) {
    this.raw.softBodiesResweepStrain = A2;
  }
  set softBodiesMaxExtraSubsteps(A2) {
    this.raw.softBodiesMaxExtraSubsteps = A2;
  }
  set softBodiesContactStiffening(A2) {
    this.raw.softBodiesContactStiffening = A2;
  }
  set softBodiesRecovery(A2) {
    let I2 = A2.intoRaw();
    this.raw.softBodiesRecovery = I2, I2.free();
  }
  set softBodiesFemLinearTolerance(A2) {
    this.raw.softBodiesFemLinearTolerance = A2;
  }
  set softBodiesFemMaxLinearIterations(A2) {
    this.raw.softBodiesFemMaxLinearIterations = A2;
  }
  set softBodiesFemMaxDenseDofs(A2) {
    this.raw.softBodiesFemMaxDenseDofs = A2;
  }
  set contact_natural_frequency(A2) {
    this.raw.contact_natural_frequency = A2;
  }
  set lengthUnit(A2) {
    this.raw.lengthUnit = A2;
  }
  set normalizedAllowedLinearError(A2) {
    this.raw.normalizedAllowedLinearError = A2;
  }
  set normalizedPredictionDistance(A2) {
    this.raw.normalizedPredictionDistance = A2;
  }
  set numSolverIterations(A2) {
    this.raw.numSolverIterations = A2;
  }
  set numInternalPgsIterations(A2) {
    this.raw.numInternalPgsIterations = A2;
  }
  set maxCcdSubsteps(A2) {
    this.raw.maxCcdSubsteps = A2;
  }
};
!(function(A2) {
  A2[A2.Revolute = 0] = "Revolute", A2[A2.Fixed = 1] = "Fixed", A2[A2.Prismatic = 2] = "Prismatic", A2[A2.Rope = 3] = "Rope", A2[A2.Spring = 4] = "Spring";
})(cI || (cI = {})), (function(A2) {
  A2[A2.AccelerationBased = 0] = "AccelerationBased", A2[A2.ForceBased = 1] = "ForceBased";
})(YI || (YI = {})), (function(A2) {
  A2[A2.LinX = 0] = "LinX", A2[A2.LinY = 1] = "LinY", A2[A2.AngX = 2] = "AngX";
})(LI || (LI = {})), (function(A2) {
  A2[A2.LinX = 1] = "LinX", A2[A2.LinY = 2] = "LinY", A2[A2.LinZ = 4] = "LinZ", A2[A2.AngX = 8] = "AngX", A2[A2.AngY = 16] = "AngY", A2[A2.AngZ = 32] = "AngZ";
})(qI || (qI = {}));
var qg = class _qg {
  constructor(A2, I2, g2) {
    this.rawSet = A2, this.bodySet = I2, this.handle = g2;
  }
  static newTyped(A2, I2, g2) {
    switch (A2.jointType(g2)) {
      case F.Revolute:
        return new eg(A2, I2, g2);
      case F.Prismatic:
        return new dg(A2, I2, g2);
      case F.Fixed:
        return new tg(A2, I2, g2);
      case F.Spring:
        return new rg(A2, I2, g2);
      case F.Rope:
        return new lg(A2, I2, g2);
      default:
        return new _qg(A2, I2, g2);
    }
  }
  finalizeDeserialization(A2) {
    this.bodySet = A2;
  }
  isValid() {
    return this.rawSet.contains(this.handle);
  }
  body1() {
    return this.bodySet.get(this.rawSet.jointBodyHandle1(this.handle));
  }
  body2() {
    return this.bodySet.get(this.rawSet.jointBodyHandle2(this.handle));
  }
  type() {
    return this.rawSet.jointType(this.handle);
  }
  anchor1(A2) {
    return this.rawSet.jointAnchor1(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  anchor2(A2) {
    return this.rawSet.jointAnchor2(this.handle, CI), BI.fromBuffer(CI, A2);
  }
  setAnchor1(A2) {
    const I2 = BI.intoRaw(A2);
    this.rawSet.jointSetAnchor1(this.handle, I2), I2.free();
  }
  setAnchor2(A2) {
    const I2 = BI.intoRaw(A2);
    this.rawSet.jointSetAnchor2(this.handle, I2), I2.free();
  }
  setContactsEnabled(A2) {
    this.rawSet.jointSetContactsEnabled(this.handle, A2);
  }
  contactsEnabled() {
    return this.rawSet.jointContactsEnabled(this.handle);
  }
};
var Hg = class extends qg {
  limitsEnabled() {
    return this.rawSet.jointLimitsEnabled(this.handle, this.rawAxis());
  }
  limitsMin() {
    return this.rawSet.jointLimitsMin(this.handle, this.rawAxis());
  }
  limitsMax() {
    return this.rawSet.jointLimitsMax(this.handle, this.rawAxis());
  }
  setLimits(A2, I2) {
    this.rawSet.jointSetLimits(this.handle, this.rawAxis(), A2, I2);
  }
  configureMotorModel(A2) {
    this.rawSet.jointConfigureMotorModel(this.handle, this.rawAxis(), A2);
  }
  setMotorMaxForce(A2) {
    this.rawSet.jointSetMotorMaxForce(this.handle, this.rawAxis(), A2);
  }
  configureMotorVelocity(A2, I2) {
    this.rawSet.jointConfigureMotorVelocity(this.handle, this.rawAxis(), A2, I2);
  }
  configureMotorPosition(A2, I2, g2) {
    this.rawSet.jointConfigureMotorPosition(this.handle, this.rawAxis(), A2, I2, g2);
  }
  configureMotor(A2, I2, g2, C2) {
    this.rawSet.jointConfigureMotor(this.handle, this.rawAxis(), A2, I2, g2, C2);
  }
};
var tg = class extends qg {
};
var lg = class extends qg {
};
var rg = class extends qg {
};
var dg = class extends Hg {
  rawAxis() {
    return N.LinX;
  }
};
var eg = class extends Hg {
  rawAxis() {
    return N.AngX;
  }
};
var pg = class _pg {
  constructor() {
  }
  static fixed(A2, I2, g2, C2) {
    let Q2 = new _pg();
    return Q2.anchor1 = A2, Q2.anchor2 = g2, Q2.frame1 = I2, Q2.frame2 = C2, Q2.jointType = cI.Fixed, Q2;
  }
  static spring(A2, I2, g2, C2, Q2) {
    let B2 = new _pg();
    return B2.anchor1 = C2, B2.anchor2 = Q2, B2.length = A2, B2.stiffness = I2, B2.damping = g2, B2.jointType = cI.Spring, B2;
  }
  static rope(A2, I2, g2) {
    let C2 = new _pg();
    return C2.anchor1 = I2, C2.anchor2 = g2, C2.length = A2, C2.jointType = cI.Rope, C2;
  }
  static revolute(A2, I2) {
    let g2 = new _pg();
    return g2.anchor1 = A2, g2.anchor2 = I2, g2.jointType = cI.Revolute, g2;
  }
  static prismatic(A2, I2, g2) {
    let C2 = new _pg();
    return C2.anchor1 = A2, C2.anchor2 = I2, C2.axis = g2, C2.jointType = cI.Prismatic, C2;
  }
  intoRaw() {
    let A2, I2, g2 = BI.intoRaw(this.anchor1), C2 = BI.intoRaw(this.anchor2), Q2 = false, B2 = 0, E2 = 0;
    switch (this.jointType) {
      case cI.Fixed:
        let i2 = EI.intoRaw(this.frame1), D2 = EI.intoRaw(this.frame2);
        I2 = S.fixed(g2, i2, C2, D2), i2.free(), D2.free();
        break;
      case cI.Spring:
        I2 = S.spring(this.length, this.stiffness, this.damping, g2, C2);
        break;
      case cI.Rope:
        I2 = S.rope(this.length, g2, C2);
        break;
      case cI.Prismatic:
        A2 = BI.intoRaw(this.axis), this.limitsEnabled && (Q2 = true, B2 = this.limits[0], E2 = this.limits[1]), I2 = S.prismatic(g2, C2, A2, Q2, B2, E2), A2.free();
        break;
      case cI.Revolute:
        I2 = S.revolute(g2, C2);
    }
    return g2.free(), C2.free(), I2;
  }
};
var ng = class {
  constructor(A2) {
    this.raw = A2 || new h(), this.map = new rI(), A2 && A2.forEachJointHandle(((I2) => {
      this.map.set(I2, qg.newTyped(A2, null, I2));
    }));
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0, this.map && this.map.clear(), this.map = void 0;
  }
  finalizeDeserialization(A2) {
    this.map.forEach(((I2) => I2.finalizeDeserialization(A2)));
  }
  createJoint(A2, I2, g2, C2, Q2) {
    const B2 = I2.intoRaw(), E2 = this.raw.createJoint(B2, g2, C2, Q2);
    B2.free();
    let i2 = qg.newTyped(this.raw, A2, E2);
    return this.map.set(E2, i2), i2;
  }
  remove(A2, I2) {
    this.raw.remove(A2, I2), this.unmap(A2);
  }
  forEachJointHandleAttachedToRigidBody(A2, I2) {
    this.raw.forEachJointAttachedToRigidBody(A2, I2);
  }
  unmap(A2) {
    this.map.delete(A2);
  }
  unmapRemovedJoints() {
    for (let A2 of this.map.getAll()) this.raw.contains(A2.handle) || this.map.delete(A2.handle);
  }
  len() {
    return this.map.len();
  }
  contains(A2) {
    return null != this.get(A2);
  }
  get(A2) {
    return this.map.get(A2);
  }
  forEach(A2) {
    this.map.forEach(A2);
  }
  getAll() {
    return this.map.getAll();
  }
};
var Tg = class _Tg {
  constructor(A2, I2) {
    this.rawSet = A2, this.handle = I2;
  }
  static newTyped(A2, I2) {
    switch (A2.jointType(I2)) {
      case F.Revolute:
        return new fg(A2, I2);
      case F.Prismatic:
        return new Og(A2, I2);
      case F.Fixed:
        return new bg(A2, I2);
      default:
        return new _Tg(A2, I2);
    }
  }
  isValid() {
    return this.rawSet.contains(this.handle);
  }
  setContactsEnabled(A2) {
    this.rawSet.jointSetContactsEnabled(this.handle, A2);
  }
  contactsEnabled() {
    return this.rawSet.jointContactsEnabled(this.handle);
  }
};
var xg = class extends Tg {
};
var bg = class extends Tg {
};
var Og = class extends xg {
  rawAxis() {
    return N.LinX;
  }
};
var fg = class extends xg {
  rawAxis() {
    return N.AngX;
  }
};
var Zg = class {
  constructor(A2) {
    this.raw = A2 || new s(), this.map = new rI(), A2 && A2.forEachJointHandle(((A3) => {
      this.map.set(A3, Tg.newTyped(this.raw, A3));
    }));
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0, this.map && this.map.clear(), this.map = void 0;
  }
  createJoint(A2, I2, g2, C2) {
    const Q2 = A2.intoRaw(), B2 = this.raw.createJoint(Q2, I2, g2, C2);
    Q2.free();
    let E2 = Tg.newTyped(this.raw, B2);
    return this.map.set(B2, E2), E2;
  }
  remove(A2, I2) {
    this.raw.remove(A2, I2), this.map.delete(A2);
  }
  unmap(A2) {
    this.map.delete(A2);
  }
  unmapRemovedJoints() {
    for (let A2 of this.map.getAll()) this.raw.contains(A2.handle) || this.map.delete(A2.handle);
  }
  len() {
    return this.map.len();
  }
  contains(A2) {
    return null != this.get(A2);
  }
  get(A2) {
    return this.map.get(A2);
  }
  forEach(A2) {
    this.map.forEach(A2);
  }
  forEachJointHandleAttachedToRigidBody(A2, I2) {
    this.raw.forEachJointAttachedToRigidBody(A2, I2);
  }
  getAll() {
    return this.map.getAll();
  }
};
!(function(A2) {
  A2[A2.Average = 0] = "Average", A2[A2.Min = 1] = "Min", A2[A2.Multiply = 2] = "Multiply", A2[A2.Max = 3] = "Max";
})(HI || (HI = {}));
var Pg = class {
  constructor(A2) {
    this.raw = A2 || new I();
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
};
var Wg = class {
  constructor(A2) {
    this.raw = A2 || new G();
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0;
  }
  forEachActiveRigidBodyHandle(A2) {
    this.raw.forEachActiveRigidBodyHandle(A2);
  }
};
var Xg = class {
  constructor(A2) {
    this.raw = A2 || new n(), this.map = new rI(), A2 && A2.forEachSoftBodyHandle(((I2) => {
      this.map.set(I2, new ag(A2, null, null, I2));
    }));
  }
  free() {
    this.raw && this.raw.free(), this.raw = void 0, this.map && this.map.clear(), this.map = void 0;
  }
  finalizeDeserialization(A2, I2) {
    this.map.forEach(((g2) => g2.finalizeDeserialization(A2, I2)));
  }
  createSoftBody(A2, I2, g2) {
    let C2 = g2.intoRaw(), Q2 = this.raw.insert(C2, A2.raw, I2.raw);
    C2.free(), A2.mapNewBodies(I2), I2.mapNewColliders(A2);
    const B2 = new ag(this.raw, A2, I2, Q2);
    return B2.userData = g2.userData, this.map.set(Q2, B2), B2;
  }
  remove(A2, I2, g2, C2, Q2, B2) {
    this.raw.remove(A2, I2.raw, g2.raw, C2.raw, Q2.raw, B2.raw), this.map.delete(A2), g2.unmapRemovedBodies(), C2.unmapRemovedColliders(), Q2.unmapRemovedJoints(), B2.unmapRemovedJoints();
  }
  addCluster(A2, I2, g2, C2) {
    let Q2 = this.raw.addCluster(A2, Uint32Array.from(I2), g2.raw, C2.raw);
    return g2.mapNewBodies(C2), void 0 === Q2 ? null : Q2;
  }
  removeCluster(A2, I2, g2, C2, Q2, B2, E2) {
    let i2 = this.raw.removeCluster(A2, I2, g2.raw, C2.raw, Q2.raw, B2.raw, E2.raw);
    return C2.unmapRemovedBodies(), Q2.unmapRemovedColliders(), B2.unmapRemovedJoints(), E2.unmapRemovedJoints(), i2;
  }
  tear(A2, I2, g2, C2, Q2, B2, E2, i2) {
    let D2 = this.raw.tear(A2, Uint32Array.from(I2), Uint32Array.from(g2), C2.raw, Q2.raw, B2.raw, E2.raw, i2.raw);
    return this.finishTopologyChange(D2, Q2, B2, E2, i2);
  }
  cut(A2, I2, g2, C2, Q2, B2, E2) {
    let i2 = [];
    for (let A3 of I2) i2.push(A3.x, A3.y);
    let D2 = this.raw.cut(A2, Float32Array.from(i2), g2.raw, C2.raw, Q2.raw, B2.raw, E2.raw);
    return this.finishTopologyChange(D2, C2, Q2, B2, E2);
  }
  finishTopologyChange(A2, I2, g2, C2, Q2) {
    return A2 ? (this.mapNewSoftBodies(I2, g2), I2.mapNewBodies(g2), g2.mapNewColliders(I2), I2.unmapRemovedBodies(), g2.unmapRemovedColliders(), C2.unmapRemovedJoints(), Q2.unmapRemovedJoints(), new Yg(A2)) : null;
  }
  mapNewSoftBodies(A2, I2) {
    this.raw.forEachSoftBodyHandle(((g2) => {
      this.map.get(g2) || this.map.set(g2, new ag(this.raw, A2, I2, g2));
    }));
  }
  wakeUp(A2, I2, g2) {
    this.raw.wakeUp(A2, I2.raw, g2);
  }
  len() {
    return this.map.len();
  }
  contains(A2) {
    return null != this.get(A2);
  }
  get(A2) {
    return this.map.get(A2);
  }
  forEach(A2) {
    this.map.forEach(A2);
  }
  getAll() {
    return this.map.getAll();
  }
};
function Vg(A2, I2, g2, C2) {
  return new (g2 || (g2 = Promise))((function(Q2, B2) {
    function E2(A3) {
      try {
        D2(C2.next(A3));
      } catch (A4) {
        B2(A4);
      }
    }
    function i2(A3) {
      try {
        D2(C2.throw(A3));
      } catch (A4) {
        B2(A4);
      }
    }
    function D2(A3) {
      var I3;
      A3.done ? Q2(A3.value) : (I3 = A3.value, I3 instanceof g2 ? I3 : new g2((function(A4) {
        A4(I3);
      }))).then(E2, i2);
    }
    D2((C2 = C2.apply(A2, I2 || [])).next());
  }));
}
for (jg = { byteLength: function(A2) {
  var I2 = AC(A2), g2 = I2[0], C2 = I2[1];
  return 3 * (g2 + C2) / 4 - C2;
}, toByteArray: function(A2) {
  var I2, g2, C2 = AC(A2), Q2 = C2[0], B2 = C2[1], E2 = new ug((function(A3, I3, g3) {
    return 3 * (I3 + g3) / 4 - g3;
  })(0, Q2, B2)), i2 = 0, D2 = B2 > 0 ? Q2 - 4 : Q2;
  for (g2 = 0; g2 < D2; g2 += 4) I2 = zg[A2.charCodeAt(g2)] << 18 | zg[A2.charCodeAt(g2 + 1)] << 12 | zg[A2.charCodeAt(g2 + 2)] << 6 | zg[A2.charCodeAt(g2 + 3)], E2[i2++] = I2 >> 16 & 255, E2[i2++] = I2 >> 8 & 255, E2[i2++] = 255 & I2;
  2 === B2 && (I2 = zg[A2.charCodeAt(g2)] << 2 | zg[A2.charCodeAt(g2 + 1)] >> 4, E2[i2++] = 255 & I2);
  1 === B2 && (I2 = zg[A2.charCodeAt(g2)] << 10 | zg[A2.charCodeAt(g2 + 1)] << 4 | zg[A2.charCodeAt(g2 + 2)] >> 2, E2[i2++] = I2 >> 8 & 255, E2[i2++] = 255 & I2);
  return E2;
}, fromByteArray: function(A2) {
  for (var I2, g2 = A2.length, C2 = g2 % 3, Q2 = [], B2 = 16383, E2 = 0, i2 = g2 - C2; E2 < i2; E2 += B2) Q2.push(IC(A2, E2, E2 + B2 > i2 ? i2 : E2 + B2));
  1 === C2 ? (I2 = A2[g2 - 1], Q2.push(mg[I2 >> 2] + mg[I2 << 4 & 63] + "==")) : 2 === C2 && (I2 = (A2[g2 - 2] << 8) + A2[g2 - 1], Q2.push(mg[I2 >> 10] + mg[I2 >> 4 & 63] + mg[I2 << 2 & 63] + "="));
  return Q2.join("");
} }, mg = [], zg = [], ug = "undefined" != typeof Uint8Array ? Uint8Array : Array, vg = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", _g = 0, $g = vg.length; _g < $g; ++_g) mg[_g] = vg[_g], zg[vg.charCodeAt(_g)] = _g;
var jg;
var mg;
var zg;
var ug;
var vg;
var _g;
var $g;
function AC(A2) {
  var I2 = A2.length;
  if (I2 % 4 > 0) throw new Error("Invalid string. Length must be a multiple of 4");
  var g2 = A2.indexOf("=");
  return -1 === g2 && (g2 = I2), [g2, g2 === I2 ? 0 : 4 - g2 % 4];
}
function IC(A2, I2, g2) {
  for (var C2, Q2, B2 = [], E2 = I2; E2 < g2; E2 += 3) C2 = (A2[E2] << 16 & 16711680) + (A2[E2 + 1] << 8 & 65280) + (255 & A2[E2 + 2]), B2.push(mg[(Q2 = C2) >> 18 & 63] + mg[Q2 >> 12 & 63] + mg[Q2 >> 6 & 63] + mg[63 & Q2]);
  return B2.join("");
}
function gC() {
  return Vg(this, void 0, void 0, (function* () {
    yield gI({ module_or_path: yield __wasmBesideThisFile() });
  }));
}
function CC() {
  return (function() {
    let A2, I2;
    try {
      const Q2 = AI.__wbindgen_add_to_stack_pointer(-16);
      AI.version(Q2);
      var g2 = dA().getInt32(Q2 + 0, true), C2 = dA().getInt32(Q2 + 4, true);
      return A2 = g2, I2 = C2, xA(g2, C2);
    } finally {
      AI.__wbindgen_add_to_stack_pointer(16), AI.__wbindgen_export2(A2, I2, 1);
    }
  })();
}
function QC(A2) {
  var I2;
  I2 = A2, AI.reserve_memory(I2);
}
zg["-".charCodeAt(0)] = 62, zg["_".charCodeAt(0)] = 63;
var BC = Object.freeze({ __proto__: null, version: CC, reserveMemory: QC, scratchBuffer: CI, Vector2: QI, VectorOps: BI, RotationOps: EI, get RigidBodyType() {
  return iI;
}, RigidBody: tI, RigidBodyDesc: lI, RigidBodySet: dI, IntegrationParameters: Lg, get JointType() {
  return cI;
}, get MotorModel() {
  return YI;
}, get JointAxis() {
  return LI;
}, get JointAxesMask() {
  return qI;
}, ImpulseJoint: qg, UnitImpulseJoint: Hg, FixedImpulseJoint: tg, RopeImpulseJoint: lg, SpringImpulseJoint: rg, PrismaticImpulseJoint: dg, RevoluteImpulseJoint: eg, JointData: pg, ImpulseJointSet: ng, MultibodyJoint: Tg, UnitMultibodyJoint: xg, FixedMultibodyJoint: bg, PrismaticMultibodyJoint: Og, RevoluteMultibodyJoint: fg, MultibodyJointSet: Zg, get CoefficientCombineRule() {
  return HI;
}, CCDSolver: Pg, IslandManager: Wg, get SoftBodyCellModel() {
  return UI;
}, get SoftEdgePlasticFlow() {
  return kI;
}, get SoftBodySolver() {
  return RI;
}, get SoftPatchConstraints() {
  return JI;
}, SoftRecoverySettings: kg, get SoftMeshBindingMode() {
  return aI;
}, SoftMeshBinding: Rg, SoftBodyMaterial: Jg, SoftBody: ag, SoftBodyDesc: cg, SoftBodyTearEvent: Yg, SoftBodySet: Xg, BroadPhase: ZI, NarrowPhase: PI, TempContactManifold: WI, Shape: VI, get ShapeType() {
  return oI;
}, get PolylineFlags() {
  return wI;
}, get CompoundFlags() {
  return SI;
}, get TriMeshFlags() {
  return hI;
}, Ball: jI, HalfSpace: mI, Cuboid: zI, RoundCuboid: uI, Capsule: vI, Segment: _I, Triangle: $I, RoundTriangle: Ag, Polyline: Ig, Voxels: gg, Compound: Cg, TriMesh: Qg, ConvexPolygon: Bg, RoundConvexPolygon: Eg, Heightfield: ig, get ActiveCollisionTypes() {
  return sI;
}, Collider: sg, get MassPropsMode() {
  return MI;
}, ColliderDesc: Mg, ColliderSet: Ug, get FeatureType() {
  return DI;
}, Ray: eI, RayIntersection: pI, RayColliderIntersection: nI, RayColliderHit: TI, PointProjection: xI, PointColliderProjection: bI, ShapeCastHit: OI, ColliderShapeCastHit: fI, ShapeContact: XI, World: Ng, PhysicsPipeline: Dg, SerializationPipeline: og, get ActiveEvents() {
  return GI;
}, TempContactForceEvent: Fg, EventQueue: Kg, get ActiveHooks() {
  return NI;
}, get SolverFlags() {
  return FI;
}, DebugRenderBuffers: wg, DebugRenderPipeline: Sg, get QueryFilterFlags() {
  return KI;
}, init: gC, CharacterCollision: hg, KinematicCharacterController: yg, get PidAxesMask() {
  return yI;
}, PidController: Gg });
async function __wasmBesideThisFile() {
  const simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
  const url = new URL(simd ? "./rapier2d-simd-0.21.0.wasm" : "./rapier2d-0.21.0.wasm", import.meta.url);
  if (url.protocol === "file:") return (await import("node:fs/promises")).readFile(url);
  return url;
}
export {
  sI as ActiveCollisionTypes,
  GI as ActiveEvents,
  NI as ActiveHooks,
  jI as Ball,
  ZI as BroadPhase,
  Pg as CCDSolver,
  vI as Capsule,
  hg as CharacterCollision,
  HI as CoefficientCombineRule,
  sg as Collider,
  Mg as ColliderDesc,
  Ug as ColliderSet,
  fI as ColliderShapeCastHit,
  Cg as Compound,
  SI as CompoundFlags,
  Bg as ConvexPolygon,
  zI as Cuboid,
  wg as DebugRenderBuffers,
  Sg as DebugRenderPipeline,
  Kg as EventQueue,
  DI as FeatureType,
  tg as FixedImpulseJoint,
  bg as FixedMultibodyJoint,
  mI as HalfSpace,
  ig as Heightfield,
  qg as ImpulseJoint,
  ng as ImpulseJointSet,
  Lg as IntegrationParameters,
  Wg as IslandManager,
  qI as JointAxesMask,
  LI as JointAxis,
  pg as JointData,
  cI as JointType,
  yg as KinematicCharacterController,
  MI as MassPropsMode,
  YI as MotorModel,
  Tg as MultibodyJoint,
  Zg as MultibodyJointSet,
  PI as NarrowPhase,
  Dg as PhysicsPipeline,
  yI as PidAxesMask,
  Gg as PidController,
  bI as PointColliderProjection,
  xI as PointProjection,
  Ig as Polyline,
  wI as PolylineFlags,
  dg as PrismaticImpulseJoint,
  Og as PrismaticMultibodyJoint,
  KI as QueryFilterFlags,
  eI as Ray,
  TI as RayColliderHit,
  nI as RayColliderIntersection,
  pI as RayIntersection,
  eg as RevoluteImpulseJoint,
  fg as RevoluteMultibodyJoint,
  tI as RigidBody,
  lI as RigidBodyDesc,
  dI as RigidBodySet,
  iI as RigidBodyType,
  lg as RopeImpulseJoint,
  EI as RotationOps,
  Eg as RoundConvexPolygon,
  uI as RoundCuboid,
  Ag as RoundTriangle,
  _I as Segment,
  og as SerializationPipeline,
  VI as Shape,
  OI as ShapeCastHit,
  XI as ShapeContact,
  oI as ShapeType,
  ag as SoftBody,
  UI as SoftBodyCellModel,
  cg as SoftBodyDesc,
  Jg as SoftBodyMaterial,
  Xg as SoftBodySet,
  RI as SoftBodySolver,
  Yg as SoftBodyTearEvent,
  kI as SoftEdgePlasticFlow,
  Rg as SoftMeshBinding,
  aI as SoftMeshBindingMode,
  JI as SoftPatchConstraints,
  kg as SoftRecoverySettings,
  FI as SolverFlags,
  rg as SpringImpulseJoint,
  Fg as TempContactForceEvent,
  WI as TempContactManifold,
  Qg as TriMesh,
  hI as TriMeshFlags,
  $I as Triangle,
  Hg as UnitImpulseJoint,
  xg as UnitMultibodyJoint,
  QI as Vector2,
  BI as VectorOps,
  gg as Voxels,
  Ng as World,
  BC as default,
  gC as init,
  QC as reserveMemory,
  CI as scratchBuffer,
  CC as version
};
