// src/main.ts
import * as THREE4 from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/BVH.js
import { Box3 as Box33 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/Constants.js
var CENTER = 0;
var AVERAGE = 1;
var SAH = 2;
var CONTAINED = 2;
var PRIMITIVE_INTERSECT_COST = 1.25;
var TRAVERSAL_COST = 1;
var BYTES_PER_NODE = 6 * 4 + 4 + 4;
var UINT32_PER_NODE = BYTES_PER_NODE / 4;
var IS_LEAFNODE_FLAG = 65535;
var LEAFNODE_MASK_32 = IS_LEAFNODE_FLAG << 16;
var FLOAT32_EPSILON = Math.pow(2, -24);
var SKIP_GENERATION = /* @__PURE__ */ Symbol("SKIP_GENERATION");
var DEFAULT_OPTIONS = {
  strategy: CENTER,
  maxDepth: 40,
  targetLeafSize: 10,
  useSharedArrayBuffer: false,
  setBoundingBox: true,
  onProgress: null,
  indirect: false,
  verbose: true,
  range: null,
  [SKIP_GENERATION]: false
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/ArrayBoxUtilities.js
function arrayToBox(nodeIndex32, array, target) {
  target.min.x = array[nodeIndex32];
  target.min.y = array[nodeIndex32 + 1];
  target.min.z = array[nodeIndex32 + 2];
  target.max.x = array[nodeIndex32 + 3];
  target.max.y = array[nodeIndex32 + 4];
  target.max.z = array[nodeIndex32 + 5];
  return target;
}
function getLongestEdgeIndex(bounds) {
  let splitDimIdx = -1;
  let splitDist = -Infinity;
  for (let i = 0; i < 3; i++) {
    const dist = bounds[i + 3] - bounds[i];
    if (dist > splitDist) {
      splitDist = dist;
      splitDimIdx = i;
    }
  }
  return splitDimIdx;
}
function expandByPrimitiveBounds(startIndex, primitiveBounds, bounds) {
  for (let d = 0; d < 3; d++) {
    const tCenter = primitiveBounds[startIndex + 2 * d];
    const tHalf = primitiveBounds[startIndex + 2 * d + 1];
    const tMin = tCenter - tHalf;
    const tMax = tCenter + tHalf;
    if (tMin < bounds[d]) {
      bounds[d] = tMin;
    }
    if (tMax > bounds[d + 3]) {
      bounds[d + 3] = tMax;
    }
  }
}
function computeSurfaceArea(bounds) {
  const d0 = bounds[3] - bounds[0];
  const d1 = bounds[4] - bounds[1];
  const d2 = bounds[5] - bounds[2];
  return 2 * (d0 * d1 + d1 * d2 + d2 * d0);
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/nodeBufferUtils.js
function IS_LEAF(n16, uint16Array) {
  return uint16Array[n16 + 15] === IS_LEAFNODE_FLAG;
}
function OFFSET(n32, uint32Array) {
  return uint32Array[n32 + 6];
}
function COUNT(n16, uint16Array) {
  return uint16Array[n16 + 14];
}
function LEFT_NODE(n32) {
  return n32 + UINT32_PER_NODE;
}
function RIGHT_NODE(n32, uint32Array) {
  const relativeOffset = uint32Array[n32 + 6];
  return n32 + relativeOffset * UINT32_PER_NODE;
}
function SPLIT_AXIS(n32, uint32Array) {
  return uint32Array[n32 + 7];
}
function BOUNDING_DATA_INDEX(n32) {
  return n32;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/computeBoundsUtils.js
function getBounds(primitiveBounds, offset, count, target, centroidTarget) {
  let minx = Infinity;
  let miny = Infinity;
  let minz = Infinity;
  let maxx = -Infinity;
  let maxy = -Infinity;
  let maxz = -Infinity;
  let cminx = Infinity;
  let cminy = Infinity;
  let cminz = Infinity;
  let cmaxx = -Infinity;
  let cmaxy = -Infinity;
  let cmaxz = -Infinity;
  const boundsOffset = primitiveBounds.offset || 0;
  for (let i = (offset - boundsOffset) * 6, end = (offset + count - boundsOffset) * 6; i < end; i += 6) {
    const cx = primitiveBounds[i + 0];
    const hx = primitiveBounds[i + 1];
    const lx = cx - hx;
    const rx = cx + hx;
    if (lx < minx) minx = lx;
    if (rx > maxx) maxx = rx;
    if (cx < cminx) cminx = cx;
    if (cx > cmaxx) cmaxx = cx;
    const cy = primitiveBounds[i + 2];
    const hy = primitiveBounds[i + 3];
    const ly = cy - hy;
    const ry = cy + hy;
    if (ly < miny) miny = ly;
    if (ry > maxy) maxy = ry;
    if (cy < cminy) cminy = cy;
    if (cy > cmaxy) cmaxy = cy;
    const cz = primitiveBounds[i + 4];
    const hz = primitiveBounds[i + 5];
    const lz = cz - hz;
    const rz = cz + hz;
    if (lz < minz) minz = lz;
    if (rz > maxz) maxz = rz;
    if (cz < cminz) cminz = cz;
    if (cz > cmaxz) cmaxz = cz;
  }
  target[0] = minx;
  target[1] = miny;
  target[2] = minz;
  target[3] = maxx;
  target[4] = maxy;
  target[5] = maxz;
  centroidTarget[0] = cminx;
  centroidTarget[1] = cminy;
  centroidTarget[2] = cminz;
  centroidTarget[3] = cmaxx;
  centroidTarget[4] = cmaxy;
  centroidTarget[5] = cmaxz;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/splitUtils.js
var BIN_COUNT = 8;
var SWEEP_COUNT = 8;
var binCounts = /* @__PURE__ */ new Int32Array(BIN_COUNT);
var binBounds = /* @__PURE__ */ new Float32Array(BIN_COUNT * 6);
var binRightBounds = /* @__PURE__ */ new Float32Array(BIN_COUNT * 6);
var leftBounds = /* @__PURE__ */ new Float32Array(6);
var rightBounds = /* @__PURE__ */ new Float32Array(6);
var sweepOrder = /* @__PURE__ */ new Int32Array(SWEEP_COUNT);
var sweepRightBounds = /* @__PURE__ */ new Float32Array(SWEEP_COUNT * 6);
function expandBoundsAt(startIndex, primitiveBounds, bounds, offset) {
  for (let d = 0; d < 3; d++) {
    const center = primitiveBounds[startIndex + 2 * d];
    const half = primitiveBounds[startIndex + 2 * d + 1];
    const min = center - half;
    const max = center + half;
    if (min < bounds[offset + d]) bounds[offset + d] = min;
    if (max > bounds[offset + d + 3]) bounds[offset + d + 3] = max;
  }
}
function computeSurfaceAreaAt(array, offset) {
  const d0 = array[offset + 3] - array[offset];
  const d1 = array[offset + 4] - array[offset + 1];
  const d2 = array[offset + 5] - array[offset + 2];
  return 2 * (d0 * d1 + d1 * d2 + d2 * d0);
}
function getOptimalSplit(nodeBoundingData, centroidBoundingData, primitiveBounds, offset, count, strategy) {
  let axis = -1;
  let pos = 0;
  if (strategy === CENTER) {
    axis = getLongestEdgeIndex(centroidBoundingData);
    if (axis !== -1) {
      pos = (centroidBoundingData[axis] + centroidBoundingData[axis + 3]) / 2;
    }
  } else if (strategy === AVERAGE) {
    axis = getLongestEdgeIndex(nodeBoundingData);
    if (axis !== -1) {
      pos = getAverage(primitiveBounds, offset, count, axis);
    }
  } else if (strategy === SAH) {
    const rootSurfaceArea = computeSurfaceArea(nodeBoundingData);
    let bestCost = PRIMITIVE_INTERSECT_COST * count;
    const boundsOffset = primitiveBounds.offset || 0;
    const cStart = (offset - boundsOffset) * 6;
    const cEnd = (offset + count - boundsOffset) * 6;
    for (let a = 0; a < 3; a++) {
      const axisLeft = centroidBoundingData[a];
      const axisRight = centroidBoundingData[a + 3];
      const axisLength = axisRight - axisLeft;
      const binWidth = axisLength / BIN_COUNT;
      if (count < SWEEP_COUNT) {
        for (let i = 0; i < count; i++) {
          const c = cStart + i * 6;
          const center = primitiveBounds[c + 2 * a];
          let j = i;
          while (j > 0 && primitiveBounds[sweepOrder[j - 1] + 2 * a] > center) {
            sweepOrder[j] = sweepOrder[j - 1];
            j--;
          }
          sweepOrder[j] = c;
        }
        for (let d = 0; d < 3; d++) {
          leftBounds[d] = Infinity;
          leftBounds[d + 3] = -Infinity;
          rightBounds[d] = Infinity;
          rightBounds[d + 3] = -Infinity;
        }
        for (let i = count - 1; i >= 0; i--) {
          expandByPrimitiveBounds(sweepOrder[i], primitiveBounds, rightBounds);
          sweepRightBounds.set(rightBounds, i * 6);
        }
        for (let i = 0; i < count - 1; i++) {
          expandByPrimitiveBounds(sweepOrder[i], primitiveBounds, leftBounds);
          const candidate = primitiveBounds[sweepOrder[i + 1] + 2 * a];
          if (primitiveBounds[sweepOrder[i] + 2 * a] === candidate) {
            continue;
          }
          const leftCount = i + 1;
          const rightCount = count - leftCount;
          const leftProb = computeSurfaceArea(leftBounds) / rootSurfaceArea;
          const rightProb = computeSurfaceAreaAt(sweepRightBounds, leftCount * 6) / rootSurfaceArea;
          const cost = TRAVERSAL_COST + PRIMITIVE_INTERSECT_COST * (leftProb * leftCount + rightProb * rightCount);
          if (cost < bestCost) {
            axis = a;
            bestCost = cost;
            pos = candidate;
          }
        }
      } else {
        for (let i = 0; i < BIN_COUNT; i++) {
          binCounts[i] = 0;
          for (let d = 0; d < 3; d++) {
            binBounds[i * 6 + d] = Infinity;
            binBounds[i * 6 + d + 3] = -Infinity;
          }
        }
        for (let c = cStart; c < cEnd; c += 6) {
          const triCenter = primitiveBounds[c + 2 * a];
          const relativeCenter = triCenter - axisLeft;
          let binIndex = ~~(relativeCenter / binWidth);
          if (binIndex >= BIN_COUNT) binIndex = BIN_COUNT - 1;
          binCounts[binIndex]++;
          expandBoundsAt(c, primitiveBounds, binBounds, binIndex * 6);
        }
        const last = (BIN_COUNT - 1) * 6;
        for (let d = 0; d < 6; d++) {
          binRightBounds[last + d] = binBounds[last + d];
        }
        for (let i = BIN_COUNT - 2; i >= 0; i--) {
          const o = i * 6;
          const next = o + 6;
          for (let d = 0; d < 3; d++) {
            binRightBounds[o + d] = Math.min(binBounds[o + d], binRightBounds[next + d]);
            binRightBounds[o + d + 3] = Math.max(binBounds[o + d + 3], binRightBounds[next + d + 3]);
          }
        }
        let leftCount = 0;
        for (let i = 0; i < BIN_COUNT - 1; i++) {
          const o = i * 6;
          const binCount = binCounts[i];
          if (binCount !== 0) {
            for (let d = 0; d < 3; d++) {
              if (leftCount === 0) {
                leftBounds[d] = binBounds[o + d];
                leftBounds[d + 3] = binBounds[o + d + 3];
              } else {
                leftBounds[d] = Math.min(leftBounds[d], binBounds[o + d]);
                leftBounds[d + 3] = Math.max(leftBounds[d + 3], binBounds[o + d + 3]);
              }
            }
          }
          leftCount += binCount;
          let leftProb = 0;
          let rightProb = 0;
          if (leftCount !== 0) {
            leftProb = computeSurfaceArea(leftBounds) / rootSurfaceArea;
          }
          const rightCount = count - leftCount;
          if (rightCount !== 0) {
            rightProb = computeSurfaceAreaAt(binRightBounds, o + 6) / rootSurfaceArea;
          }
          const cost = TRAVERSAL_COST + PRIMITIVE_INTERSECT_COST * (leftProb * leftCount + rightProb * rightCount);
          if (cost < bestCost) {
            axis = a;
            bestCost = cost;
            pos = axisLeft + binWidth + i * binWidth;
          }
        }
      }
    }
  } else {
    console.warn(`BVH: Invalid build strategy value ${strategy} used.`);
  }
  return { axis, pos };
}
function getAverage(primitiveBounds, offset, count, axis) {
  let avg = 0;
  const boundsOffset = primitiveBounds.offset;
  for (let i = offset, end = offset + count; i < end; i++) {
    avg += primitiveBounds[(i - boundsOffset) * 6 + axis * 2];
  }
  return avg / count;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/sortUtils.js
function partition(buffer, stride, primitiveBounds, offset, count, split) {
  let left = offset;
  let right = offset + count - 1;
  const pos = split.pos;
  const axisOffset = split.axis * 2;
  const boundsOffset = primitiveBounds.offset || 0;
  while (true) {
    while (left <= right && primitiveBounds[(left - boundsOffset) * 6 + axisOffset] < pos) {
      left++;
    }
    while (left <= right && primitiveBounds[(right - boundsOffset) * 6 + axisOffset] >= pos) {
      right--;
    }
    if (left < right) {
      for (let i = 0; i < stride; i++) {
        let t0 = buffer[left * stride + i];
        buffer[left * stride + i] = buffer[right * stride + i];
        buffer[right * stride + i] = t0;
      }
      for (let i = 0; i < 6; i++) {
        const l = left - boundsOffset;
        const r = right - boundsOffset;
        const tb = primitiveBounds[l * 6 + i];
        primitiveBounds[l * 6 + i] = primitiveBounds[r * 6 + i];
        primitiveBounds[r * 6 + i] = tb;
      }
      left++;
      right--;
    } else {
      return left;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/buildTree.js
var MAX_POINTER = Math.pow(2, 32);
var _nodeBounds = /* @__PURE__ */ new Float32Array(6);
var _centroidBounds = /* @__PURE__ */ new Float32Array(6);
function buildTree(bvh, primitiveBounds, offset, count, options, loadRange) {
  const {
    maxDepth,
    verbose,
    targetLeafSize,
    _strictLeafSize = Infinity,
    strategy,
    onProgress,
    useSharedArrayBuffer = false
  } = options;
  const partitionBuffer = bvh.primitiveBuffer;
  const partitionStride = bvh.primitiveBufferStride;
  const BufferConstructor = useSharedArrayBuffer ? SharedArrayBuffer : ArrayBuffer;
  const buffer = new BufferConstructor(BYTES_PER_NODE * Math.max(1, 2 * Math.ceil(count) - 1));
  const float32Array = new Float32Array(buffer);
  const uint32Array = new Uint32Array(buffer);
  const uint16Array = new Uint16Array(buffer);
  let nodeCount = 0;
  let reachedMaxDepth = false;
  getBounds(primitiveBounds, offset, count, _nodeBounds, _centroidBounds);
  splitNode(offset, count, 0);
  return buffer.slice(0, nodeCount * BYTES_PER_NODE);
  function triggerProgress(primitivesProcessed) {
    if (onProgress) {
      onProgress((primitivesProcessed - loadRange.offset) / loadRange.count);
    }
  }
  function writeLeaf(node32, offset2, count2) {
    const node16 = node32 * 2;
    uint32Array[node32 + 6] = offset2;
    uint16Array[node16 + 14] = count2;
    uint16Array[node16 + 15] = IS_LEAFNODE_FLAG;
    triggerProgress(offset2 + count2);
  }
  function splitNode(offset2, count2, depth) {
    const nodeIndex = nodeCount++;
    const node32 = nodeIndex * UINT32_PER_NODE;
    float32Array.set(_nodeBounds, node32);
    if (!reachedMaxDepth && depth >= maxDepth) {
      reachedMaxDepth = true;
      if (verbose) {
        console.warn(`BVH: Max depth of ${maxDepth} reached when generating BVH. Consider increasing maxDepth.`);
      }
    }
    const mustSplit = count2 > _strictLeafSize;
    if (count2 <= targetLeafSize && !mustSplit || depth >= maxDepth) {
      writeLeaf(node32, offset2, count2);
      return;
    }
    const split = getOptimalSplit(_nodeBounds, _centroidBounds, primitiveBounds, offset2, count2, strategy);
    let splitOffset = split.axis === -1 ? -1 : partition(partitionBuffer, partitionStride, primitiveBounds, offset2, count2, split);
    if (split.axis === -1 || splitOffset === offset2 || splitOffset === offset2 + count2) {
      if (!mustSplit) {
        writeLeaf(node32, offset2, count2);
        return;
      }
      split.axis = Math.max(0, getLongestEdgeIndex(_nodeBounds));
      splitOffset = offset2 + Math.max(1, Math.floor(count2 / 2));
    }
    uint32Array[node32 + 7] = split.axis;
    const leftCount = splitOffset - offset2;
    getBounds(primitiveBounds, offset2, leftCount, _nodeBounds, _centroidBounds);
    splitNode(offset2, leftCount, depth + 1);
    const relativeRightIndex = nodeCount - nodeIndex;
    if (relativeRightIndex > MAX_POINTER) {
      throw new Error("MeshBVH: Cannot store relative child node offset greater than 32 bits.");
    }
    uint32Array[node32 + 6] = relativeRightIndex;
    const rightCount = count2 - leftCount;
    getBounds(primitiveBounds, splitOffset, rightCount, _nodeBounds, _centroidBounds);
    splitNode(splitOffset, rightCount, depth + 1);
  }
}
function buildPackedTree(bvh, options) {
  const rootRanges = bvh.getRootRanges(options.range);
  const firstRange = rootRanges[0];
  const lastRange = rootRanges[rootRanges.length - 1];
  const fullRange = {
    offset: firstRange.offset,
    count: lastRange.offset + lastRange.count - firstRange.offset
  };
  const primitiveBounds = new Float32Array(6 * fullRange.count);
  primitiveBounds.offset = fullRange.offset;
  bvh.computePrimitiveBounds(fullRange.offset, fullRange.count, primitiveBounds);
  bvh._roots = rootRanges.map((range) => {
    return buildTree(bvh, primitiveBounds, range.offset, range.count, options, fullRange);
  });
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/shapecast.js
import { Box3 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/PrimitivePool.js
var PrimitivePool = class {
  constructor(getNewPrimitive) {
    this._getNewPrimitive = getNewPrimitive;
    this._primitives = [];
  }
  getPrimitive() {
    const primitives = this._primitives;
    if (primitives.length === 0) {
      return this._getNewPrimitive();
    } else {
      return primitives.pop();
    }
  }
  releasePrimitive(primitive) {
    this._primitives.push(primitive);
  }
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/BufferStack.js
var _BufferStack = class {
  constructor() {
    this.float32Array = null;
    this.uint16Array = null;
    this.uint32Array = null;
    const stack = [];
    let prevBuffer = null;
    this.setBuffer = (buffer) => {
      if (prevBuffer) {
        stack.push(prevBuffer);
      }
      prevBuffer = buffer;
      this.float32Array = new Float32Array(buffer);
      this.uint16Array = new Uint16Array(buffer);
      this.uint32Array = new Uint32Array(buffer);
    };
    this.clearBuffer = () => {
      prevBuffer = null;
      this.float32Array = null;
      this.uint16Array = null;
      this.uint32Array = null;
      if (stack.length !== 0) {
        this.setBuffer(stack.pop());
      }
    };
  }
};
var BufferStack = /* @__PURE__ */ new _BufferStack();

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/shapecast.js
var _box1;
var _box2;
var boxStack = [];
var boxPool = /* @__PURE__ */ new PrimitivePool(() => new Box3());
function shapecast(bvh, root, intersectsBounds, intersectsRange, boundsTraverseOrder, nodeOffset) {
  _box1 = boxPool.getPrimitive();
  _box2 = boxPool.getPrimitive();
  boxStack.push(_box1, _box2);
  BufferStack.setBuffer(bvh._roots[root]);
  const result = shapecastTraverse(0, bvh.geometry, intersectsBounds, intersectsRange, boundsTraverseOrder, nodeOffset);
  BufferStack.clearBuffer();
  boxPool.releasePrimitive(_box1);
  boxPool.releasePrimitive(_box2);
  boxStack.pop();
  boxStack.pop();
  const length = boxStack.length;
  if (length > 0) {
    _box2 = boxStack[length - 1];
    _box1 = boxStack[length - 2];
  }
  return result;
}
function shapecastTraverse(nodeIndex32, geometry, intersectsBoundsFunc, intersectsRangeFunc, nodeScoreFunc = null, nodeIndexOffset = 0, depth = 0) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    arrayToBox(BOUNDING_DATA_INDEX(nodeIndex32), float32Array, _box1);
    return intersectsRangeFunc(offset, count, false, depth, nodeIndexOffset + nodeIndex32 / UINT32_PER_NODE, _box1);
  } else {
    let getLeftOffset = function(nodeIndex322) {
      const { uint16Array: uint16Array2, uint32Array: uint32Array2 } = BufferStack;
      let nodeIndex162 = nodeIndex322 * 2;
      while (!IS_LEAF(nodeIndex162, uint16Array2)) {
        nodeIndex322 = LEFT_NODE(nodeIndex322);
        nodeIndex162 = nodeIndex322 * 2;
      }
      return OFFSET(nodeIndex322, uint32Array2);
    }, getRightEndOffset = function(nodeIndex322) {
      const { uint16Array: uint16Array2, uint32Array: uint32Array2 } = BufferStack;
      let nodeIndex162 = nodeIndex322 * 2;
      while (!IS_LEAF(nodeIndex162, uint16Array2)) {
        nodeIndex322 = RIGHT_NODE(nodeIndex322, uint32Array2);
        nodeIndex162 = nodeIndex322 * 2;
      }
      return OFFSET(nodeIndex322, uint32Array2) + COUNT(nodeIndex162, uint16Array2);
    };
    const left = LEFT_NODE(nodeIndex32);
    const right = RIGHT_NODE(nodeIndex32, uint32Array);
    let c1 = left;
    let c2 = right;
    let score1, score2;
    let box1, box2;
    if (nodeScoreFunc) {
      box1 = _box1;
      box2 = _box2;
      arrayToBox(BOUNDING_DATA_INDEX(c1), float32Array, box1);
      arrayToBox(BOUNDING_DATA_INDEX(c2), float32Array, box2);
      score1 = nodeScoreFunc(box1);
      score2 = nodeScoreFunc(box2);
      if (score2 < score1) {
        c1 = right;
        c2 = left;
        const temp5 = score1;
        score1 = score2;
        score2 = temp5;
        box1 = box2;
      }
    }
    if (!box1) {
      box1 = _box1;
      arrayToBox(BOUNDING_DATA_INDEX(c1), float32Array, box1);
    }
    const isC1Leaf = IS_LEAF(c1 * 2, uint16Array);
    const c1Intersection = intersectsBoundsFunc(box1, isC1Leaf, score1, depth + 1, nodeIndexOffset + c1 / UINT32_PER_NODE);
    let c1StopTraversal;
    if (c1Intersection === CONTAINED) {
      const offset = getLeftOffset(c1);
      const end = getRightEndOffset(c1);
      const count = end - offset;
      c1StopTraversal = intersectsRangeFunc(offset, count, true, depth + 1, nodeIndexOffset + c1 / UINT32_PER_NODE, box1);
    } else {
      c1StopTraversal = c1Intersection && shapecastTraverse(
        c1,
        geometry,
        intersectsBoundsFunc,
        intersectsRangeFunc,
        nodeScoreFunc,
        nodeIndexOffset,
        depth + 1
      );
    }
    if (c1StopTraversal) return true;
    box2 = _box2;
    arrayToBox(BOUNDING_DATA_INDEX(c2), float32Array, box2);
    const isC2Leaf = IS_LEAF(c2 * 2, uint16Array);
    const c2Intersection = intersectsBoundsFunc(box2, isC2Leaf, score2, depth + 1, nodeIndexOffset + c2 / UINT32_PER_NODE);
    let c2StopTraversal;
    if (c2Intersection === CONTAINED) {
      const offset = getLeftOffset(c2);
      const end = getRightEndOffset(c2);
      const count = end - offset;
      c2StopTraversal = intersectsRangeFunc(offset, count, true, depth + 1, nodeIndexOffset + c2 / UINT32_PER_NODE, box2);
    } else {
      c2StopTraversal = c2Intersection && shapecastTraverse(
        c2,
        geometry,
        intersectsBoundsFunc,
        intersectsRangeFunc,
        nodeScoreFunc,
        nodeIndexOffset,
        depth + 1
      );
    }
    if (c2StopTraversal) return true;
    return false;
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/bvhcast.js
import { Box3 as Box32, Matrix4 } from "three";
var _bufferStack1 = /* @__PURE__ */ new BufferStack.constructor();
var _bufferStack2 = /* @__PURE__ */ new BufferStack.constructor();
var _boxPool = /* @__PURE__ */ new PrimitivePool(() => new Box32());
var _leftBox1 = /* @__PURE__ */ new Box32();
var _rightBox1 = /* @__PURE__ */ new Box32();
var _leftBox2 = /* @__PURE__ */ new Box32();
var _rightBox2 = /* @__PURE__ */ new Box32();
var _active = false;
function bvhcast(bvh, otherBvh, matrixToLocal, intersectsRanges) {
  if (_active) {
    throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");
  }
  _active = true;
  const roots = bvh._roots;
  const otherRoots = otherBvh._roots;
  let result;
  let nodeOffset1 = 0;
  let nodeOffset2 = 0;
  const invMat = new Matrix4().copy(matrixToLocal).invert();
  for (let i = 0, il = roots.length; i < il; i++) {
    _bufferStack1.setBuffer(roots[i]);
    nodeOffset2 = 0;
    const localBox = _boxPool.getPrimitive();
    arrayToBox(BOUNDING_DATA_INDEX(0), _bufferStack1.float32Array, localBox);
    localBox.applyMatrix4(invMat);
    for (let j = 0, jl = otherRoots.length; j < jl; j++) {
      _bufferStack2.setBuffer(otherRoots[j]);
      result = _traverse(
        0,
        0,
        matrixToLocal,
        invMat,
        intersectsRanges,
        nodeOffset1,
        nodeOffset2,
        0,
        0,
        localBox
      );
      _bufferStack2.clearBuffer();
      nodeOffset2 += otherRoots[j].byteLength / BYTES_PER_NODE;
      if (result) {
        break;
      }
    }
    _boxPool.releasePrimitive(localBox);
    _bufferStack1.clearBuffer();
    nodeOffset1 += roots[i].byteLength / BYTES_PER_NODE;
    if (result) {
      break;
    }
  }
  _active = false;
  return result;
}
function _traverse(node1Index32, node2Index32, matrix2to1, matrix1to2, intersectsRangesFunc, node1IndexOffset = 0, node2IndexOffset = 0, depth1 = 0, depth2 = 0, currBox = null, reversed = false) {
  let bufferStack1, bufferStack2;
  if (reversed) {
    bufferStack1 = _bufferStack2;
    bufferStack2 = _bufferStack1;
  } else {
    bufferStack1 = _bufferStack1;
    bufferStack2 = _bufferStack2;
  }
  const float32Array1 = bufferStack1.float32Array, uint32Array1 = bufferStack1.uint32Array, uint16Array1 = bufferStack1.uint16Array, float32Array2 = bufferStack2.float32Array, uint32Array2 = bufferStack2.uint32Array, uint16Array2 = bufferStack2.uint16Array;
  const node1Index16 = node1Index32 * 2;
  const node2Index16 = node2Index32 * 2;
  const isLeaf1 = IS_LEAF(node1Index16, uint16Array1);
  const isLeaf2 = IS_LEAF(node2Index16, uint16Array2);
  let result = false;
  if (isLeaf2 && isLeaf1) {
    if (reversed) {
      result = intersectsRangesFunc(
        OFFSET(node2Index32, uint32Array2),
        COUNT(node2Index32 * 2, uint16Array2),
        OFFSET(node1Index32, uint32Array1),
        COUNT(node1Index32 * 2, uint16Array1),
        depth2,
        node2IndexOffset + node2Index32 / UINT32_PER_NODE,
        depth1,
        node1IndexOffset + node1Index32 / UINT32_PER_NODE
      );
    } else {
      result = intersectsRangesFunc(
        OFFSET(node1Index32, uint32Array1),
        COUNT(node1Index32 * 2, uint16Array1),
        OFFSET(node2Index32, uint32Array2),
        COUNT(node2Index32 * 2, uint16Array2),
        depth1,
        node1IndexOffset + node1Index32 / UINT32_PER_NODE,
        depth2,
        node2IndexOffset + node2Index32 / UINT32_PER_NODE
      );
    }
  } else if (isLeaf2) {
    const newBox = _boxPool.getPrimitive();
    arrayToBox(BOUNDING_DATA_INDEX(node2Index32), float32Array2, newBox);
    newBox.applyMatrix4(matrix2to1);
    const cl1 = LEFT_NODE(node1Index32);
    const cr1 = RIGHT_NODE(node1Index32, uint32Array1);
    arrayToBox(BOUNDING_DATA_INDEX(cl1), float32Array1, _leftBox1);
    arrayToBox(BOUNDING_DATA_INDEX(cr1), float32Array1, _rightBox1);
    const intersectCl1 = newBox.intersectsBox(_leftBox1);
    const intersectCr1 = newBox.intersectsBox(_rightBox1);
    result = intersectCl1 && _traverse(
      node2Index32,
      cl1,
      matrix1to2,
      matrix2to1,
      intersectsRangesFunc,
      node2IndexOffset,
      node1IndexOffset,
      depth2,
      depth1 + 1,
      newBox,
      !reversed
    ) || intersectCr1 && _traverse(
      node2Index32,
      cr1,
      matrix1to2,
      matrix2to1,
      intersectsRangesFunc,
      node2IndexOffset,
      node1IndexOffset,
      depth2,
      depth1 + 1,
      newBox,
      !reversed
    );
    _boxPool.releasePrimitive(newBox);
  } else {
    const cl2 = LEFT_NODE(node2Index32);
    const cr2 = RIGHT_NODE(node2Index32, uint32Array2);
    arrayToBox(BOUNDING_DATA_INDEX(cl2), float32Array2, _leftBox2);
    arrayToBox(BOUNDING_DATA_INDEX(cr2), float32Array2, _rightBox2);
    const leftIntersects = currBox.intersectsBox(_leftBox2);
    const rightIntersects = currBox.intersectsBox(_rightBox2);
    if (leftIntersects && rightIntersects) {
      result = _traverse(
        node1Index32,
        cl2,
        matrix2to1,
        matrix1to2,
        intersectsRangesFunc,
        node1IndexOffset,
        node2IndexOffset,
        depth1,
        depth2 + 1,
        currBox,
        reversed
      ) || _traverse(
        node1Index32,
        cr2,
        matrix2to1,
        matrix1to2,
        intersectsRangesFunc,
        node1IndexOffset,
        node2IndexOffset,
        depth1,
        depth2 + 1,
        currBox,
        reversed
      );
    } else if (leftIntersects) {
      if (isLeaf1) {
        result = _traverse(
          node1Index32,
          cl2,
          matrix2to1,
          matrix1to2,
          intersectsRangesFunc,
          node1IndexOffset,
          node2IndexOffset,
          depth1,
          depth2 + 1,
          currBox,
          reversed
        );
      } else {
        const newBox = _boxPool.getPrimitive();
        newBox.copy(_leftBox2).applyMatrix4(matrix2to1);
        const cl1 = LEFT_NODE(node1Index32);
        const cr1 = RIGHT_NODE(node1Index32, uint32Array1);
        arrayToBox(BOUNDING_DATA_INDEX(cl1), float32Array1, _leftBox1);
        arrayToBox(BOUNDING_DATA_INDEX(cr1), float32Array1, _rightBox1);
        const intersectCl1 = newBox.intersectsBox(_leftBox1);
        const intersectCr1 = newBox.intersectsBox(_rightBox1);
        result = intersectCl1 && _traverse(
          cl2,
          cl1,
          matrix1to2,
          matrix2to1,
          intersectsRangesFunc,
          node2IndexOffset,
          node1IndexOffset,
          depth2,
          depth1 + 1,
          newBox,
          !reversed
        ) || intersectCr1 && _traverse(
          cl2,
          cr1,
          matrix1to2,
          matrix2to1,
          intersectsRangesFunc,
          node2IndexOffset,
          node1IndexOffset,
          depth2,
          depth1 + 1,
          newBox,
          !reversed
        );
        _boxPool.releasePrimitive(newBox);
      }
    } else if (rightIntersects) {
      if (isLeaf1) {
        result = _traverse(
          node1Index32,
          cr2,
          matrix2to1,
          matrix1to2,
          intersectsRangesFunc,
          node1IndexOffset,
          node2IndexOffset,
          depth1,
          depth2 + 1,
          currBox,
          reversed
        );
      } else {
        const newBox = _boxPool.getPrimitive();
        newBox.copy(_rightBox2).applyMatrix4(matrix2to1);
        const cl1 = LEFT_NODE(node1Index32);
        const cr1 = RIGHT_NODE(node1Index32, uint32Array1);
        arrayToBox(BOUNDING_DATA_INDEX(cl1), float32Array1, _leftBox1);
        arrayToBox(BOUNDING_DATA_INDEX(cr1), float32Array1, _rightBox1);
        const intersectCl1 = newBox.intersectsBox(_leftBox1);
        const intersectCr1 = newBox.intersectsBox(_rightBox1);
        result = intersectCl1 && _traverse(
          cr2,
          cl1,
          matrix1to2,
          matrix2to1,
          intersectsRangesFunc,
          node2IndexOffset,
          node1IndexOffset,
          depth2,
          depth1 + 1,
          newBox,
          !reversed
        ) || intersectCr1 && _traverse(
          cr2,
          cr1,
          matrix1to2,
          matrix2to1,
          intersectsRangesFunc,
          node2IndexOffset,
          node1IndexOffset,
          depth2,
          depth1 + 1,
          newBox,
          !reversed
        );
        _boxPool.releasePrimitive(newBox);
      }
    }
  }
  return result;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/BVHTraversalHelper.js
var BVHTraversalHelper = new class {
  constructor() {
    let buffer = null;
    let uint32Array = null;
    let uint16Array = null;
    let traversing = false;
    this.root = null;
    this.buffer = null;
    this.uint32Array = null;
    this.uint16Array = null;
    this.setBVH = (bvh, root) => {
      if (traversing) {
        throw new Error("BVHTraversalHelper: cannot call setBVH during an active traversal.");
      }
      this.root = root;
      this.buffer = buffer = bvh._roots[root];
      this.uint16Array = uint16Array = new Uint16Array(buffer);
      this.uint32Array = uint32Array = new Uint32Array(buffer);
    };
    this.reset = () => {
      this.root = null;
      this.buffer = buffer = null;
      this.uint16Array = uint16Array = null;
      this.uint32Array = uint32Array = null;
    };
    this.getRangeStart = (node32Index) => {
      let node16Index = node32Index * 2;
      while (!IS_LEAF(node16Index, uint16Array)) {
        node32Index = LEFT_NODE(node32Index);
        node16Index = node32Index * 2;
      }
      return OFFSET(node32Index, uint32Array);
    };
    this.getRangeEnd = (node32Index) => {
      let node16Index = node32Index * 2;
      while (!IS_LEAF(node16Index, uint16Array)) {
        node32Index = RIGHT_NODE(node32Index, uint32Array);
        node16Index = node32Index * 2;
      }
      return OFFSET(node32Index, uint32Array) + COUNT(node16Index, uint16Array);
    };
    const walk = (callback, node32Index, depth) => {
      const node16Index = node32Index * 2;
      const isLeaf = IS_LEAF(node16Index, uint16Array);
      const stopTraversal = callback(depth, isLeaf, node32Index);
      if (!stopTraversal && !isLeaf) {
        const left = LEFT_NODE(node32Index);
        const right = RIGHT_NODE(node32Index, uint32Array);
        walk(callback, left, depth + 1);
        walk(callback, right, depth + 1);
      }
    };
    this.traverseBuffer = (callback) => {
      if (traversing) {
        throw new Error("BVHTraversalHelper: cannot start a traversal during an active traversal.");
      }
      traversing = true;
      try {
        walk(callback, 0, 0);
      } finally {
        traversing = false;
      }
    };
    this.traverse = (callback) => {
      this.traverseBuffer((depth, isLeaf, node32Index) => {
        if (isLeaf) {
          const node16Index = node32Index * 2;
          const offset = uint32Array[node32Index + 6];
          const count = uint16Array[node16Index + 14];
          return callback(depth, isLeaf, new Float32Array(buffer, node32Index * 4, 6), offset, count);
        } else {
          const splitAxis = SPLIT_AXIS(node32Index, uint32Array);
          return callback(depth, isLeaf, new Float32Array(buffer, node32Index * 4, 6), splitAxis);
        }
      });
    };
  }
}();

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/BVH.js
var _tempBox = /* @__PURE__ */ new Box33();
var _tempBuffer = /* @__PURE__ */ new Float32Array(6);
var BVH = class {
  constructor() {
    this._roots = null;
    this.primitiveBuffer = null;
    this.primitiveBufferStride = null;
  }
  init(options) {
    options = {
      ...DEFAULT_OPTIONS,
      ...options
    };
    if ("maxLeafSize" in options) {
      console.warn('BVH: "maxLeafSize" option has been deprecated. Use "targetLeafSize", instead.');
      options = {
        ...options,
        targetLeafSize: options.maxLeafSize
      };
    }
    buildPackedTree(this, options);
  }
  getRootRanges() {
    throw new Error("BVH: getRootRanges() not implemented");
  }
  // write the i-th primitive bounds in a 6-value min / max format to the buffer
  // starting at the given "writeOffset"
  writePrimitiveBounds() {
    throw new Error("BVH: writePrimitiveBounds() not implemented");
  }
  // writes the union bounds of all primitives in the given range in a min / max format
  // to the buffer
  writePrimitiveRangeBounds(offset, count, targetBuffer, baseIndex) {
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (let i = offset, end = offset + count; i < end; i++) {
      this.writePrimitiveBounds(i, _tempBuffer, 0);
      const [lx, ly, lz, rx, ry, rz] = _tempBuffer;
      if (lx < minX) minX = lx;
      if (rx > maxX) maxX = rx;
      if (ly < minY) minY = ly;
      if (ry > maxY) maxY = ry;
      if (lz < minZ) minZ = lz;
      if (rz > maxZ) maxZ = rz;
    }
    targetBuffer[baseIndex + 0] = minX;
    targetBuffer[baseIndex + 1] = minY;
    targetBuffer[baseIndex + 2] = minZ;
    targetBuffer[baseIndex + 3] = maxX;
    targetBuffer[baseIndex + 4] = maxY;
    targetBuffer[baseIndex + 5] = maxZ;
    return targetBuffer;
  }
  computePrimitiveBounds(offset, count, targetBuffer) {
    const boundsOffset = targetBuffer.offset || 0;
    for (let i = offset, end = offset + count; i < end; i++) {
      this.writePrimitiveBounds(i, _tempBuffer, 0);
      const [lx, ly, lz, rx, ry, rz] = _tempBuffer;
      const cx = (lx + rx) / 2;
      const cy = (ly + ry) / 2;
      const cz = (lz + rz) / 2;
      const hx = (rx - lx) / 2;
      const hy = (ry - ly) / 2;
      const hz = (rz - lz) / 2;
      const baseIndex = (i - boundsOffset) * 6;
      targetBuffer[baseIndex + 0] = cx;
      targetBuffer[baseIndex + 1] = hx + (Math.abs(cx) + hx) * FLOAT32_EPSILON;
      targetBuffer[baseIndex + 2] = cy;
      targetBuffer[baseIndex + 3] = hy + (Math.abs(cy) + hy) * FLOAT32_EPSILON;
      targetBuffer[baseIndex + 4] = cz;
      targetBuffer[baseIndex + 5] = hz + (Math.abs(cz) + hz) * FLOAT32_EPSILON;
    }
    return targetBuffer;
  }
  /**
   * Adjusts all primitive offsets stored in the BVH leaf nodes by the given value. Useful when
   * geometry buffers have been shifted or compacted (e.g. when merging geometries).
   * @param {number} offset
   */
  shiftPrimitiveOffsets(offset) {
    const indirectBuffer = this._indirectBuffer;
    if (indirectBuffer) {
      for (let i = 0, l = indirectBuffer.length; i < l; i++) {
        indirectBuffer[i] += offset;
      }
    } else {
      const roots = this._roots;
      for (let rootIndex = 0; rootIndex < roots.length; rootIndex++) {
        const root = roots[rootIndex];
        const uint32Array = new Uint32Array(root);
        const uint16Array = new Uint16Array(root);
        const totalNodes = root.byteLength / BYTES_PER_NODE;
        for (let node = 0; node < totalNodes; node++) {
          const node32Index = UINT32_PER_NODE * node;
          const node16Index = 2 * node32Index;
          if (IS_LEAF(node16Index, uint16Array)) {
            uint32Array[node32Index + 6] += offset;
          }
        }
      }
    }
  }
  /**
   * Traverses all nodes of the BVH, invoking a callback for each node.
   *
   * For leaf nodes the callback receives `( depth, isLeaf, boundingData, offset, count )`.
   * For internal nodes it receives `( depth, isLeaf, boundingData, splitAxis )` and may
   * return `true` to stop descending into that node's children.
   *
   * @param {Function} callback
   * @param {number} [rootIndex=0]
   */
  traverse(callback, rootIndex = 0) {
    BVHTraversalHelper.setBVH(this, rootIndex);
    BVHTraversalHelper.traverse(callback);
    BVHTraversalHelper.reset();
  }
  /**
   * Refits all BVH node bounds to reflect the current primitive positions. Faster than
   * rebuilding the BVH but produces a less optimal tree after large vertex deformations.
   */
  refit() {
    const roots = this._roots;
    for (let rootIndex = 0, rootCount = roots.length; rootIndex < rootCount; rootIndex++) {
      const buffer = roots[rootIndex];
      const uint32Array = new Uint32Array(buffer);
      const uint16Array = new Uint16Array(buffer);
      const float32Array = new Float32Array(buffer);
      const totalNodes = buffer.byteLength / BYTES_PER_NODE;
      for (let nodeIndex = totalNodes - 1; nodeIndex >= 0; nodeIndex--) {
        const nodeIndex32 = nodeIndex * UINT32_PER_NODE;
        const nodeIndex16 = nodeIndex32 * 2;
        const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
        if (isLeaf) {
          const offset = OFFSET(nodeIndex32, uint32Array);
          const count = COUNT(nodeIndex16, uint16Array);
          this.writePrimitiveRangeBounds(offset, count, _tempBuffer, 0);
          float32Array.set(_tempBuffer, nodeIndex32);
        } else {
          const left = LEFT_NODE(nodeIndex32);
          const right = RIGHT_NODE(nodeIndex32, uint32Array);
          for (let i = 0; i < 3; i++) {
            const leftMin = float32Array[left + i];
            const leftMax = float32Array[left + i + 3];
            const rightMin = float32Array[right + i];
            const rightMax = float32Array[right + i + 3];
            float32Array[nodeIndex32 + i] = leftMin < rightMin ? leftMin : rightMin;
            float32Array[nodeIndex32 + i + 3] = leftMax > rightMax ? leftMax : rightMax;
          }
        }
      }
    }
  }
  /**
   * Computes the axis-aligned bounding box of all primitives in the BVH.
   * @param {Box3} target - Target box to write the result into.
   * @returns {Box3}
   */
  getBoundingBox(target) {
    target.makeEmpty();
    const roots = this._roots;
    roots.forEach((buffer) => {
      arrayToBox(0, new Float32Array(buffer), _tempBox);
      target.union(_tempBox);
    });
    return target;
  }
  /**
   * A generalized traversal function for performing spatial queries against the BVH. Returns
   * `true` as soon as a primitive has been reported as intersected. The tree is traversed
   * depth-first; `boundsTraverseOrder` controls which child is visited first. Returning
   * `CONTAINED` from `intersectsBounds` skips further child traversal and intersects all
   * primitives in that subtree immediately.
   *
   * @param {Object} callbacks
   * @param {IntersectsBoundsCallback} callbacks.intersectsBounds
   * @param {IntersectsRangeCallback} [callbacks.intersectsRange]
   * @param {BoundsTraverseOrderCallback} [callbacks.boundsTraverseOrder]
   * @returns {boolean}
   */
  // TODO: see if we can get rid of "iterateFunc" here as well as the primitive so the function
  // API aligns with the "shapecast" implementation
  shapecast(callbacks) {
    let {
      boundsTraverseOrder,
      intersectsBounds,
      intersectsRange,
      intersectsPrimitive,
      scratchPrimitive,
      iterate
    } = callbacks;
    if (intersectsRange && intersectsPrimitive) {
      const originalIntersectsRange = intersectsRange;
      intersectsRange = (offset, count, contained, depth, nodeIndex) => {
        if (!originalIntersectsRange(offset, count, contained, depth, nodeIndex)) {
          return iterate(offset, count, this, intersectsPrimitive, contained, depth, scratchPrimitive);
        }
        return true;
      };
    } else if (!intersectsRange) {
      if (intersectsPrimitive) {
        intersectsRange = (offset, count, contained, depth) => {
          return iterate(offset, count, this, intersectsPrimitive, contained, depth, scratchPrimitive);
        };
      } else {
        intersectsRange = (offset, count, contained) => {
          return contained;
        };
      }
    }
    let result = false;
    let nodeOffset = 0;
    const roots = this._roots;
    for (let i = 0, l = roots.length; i < l; i++) {
      const root = roots[i];
      result = shapecast(this, i, intersectsBounds, intersectsRange, boundsTraverseOrder, nodeOffset);
      if (result) {
        break;
      }
      nodeOffset += root.byteLength / BYTES_PER_NODE;
    }
    return result;
  }
  /**
   * Simultaneously traverses two BVH structures to find intersecting primitive pairs. Returns
   * `true` as soon as any intersection is reported. Both trees are traversed depth-first with
   * alternating descent. `matrixToLocal` transforms `otherBvh` into the local space of this BVH.
   *
   * @param {BVH} otherBvh
   * @param {Matrix4} matrixToLocal
   * @param {Object} callbacks
   * @param {IntersectsRangesCallback} callbacks.intersectsRanges
   * @returns {boolean}
   */
  bvhcast(otherBvh, matrixToLocal, callbacks) {
    let { intersectsRanges } = callbacks;
    return bvhcast(this, otherBvh, matrixToLocal, intersectsRanges);
  }
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/GeometryBVH.js
import { Box3 as Box34 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/BufferUtils.js
function isSharedArrayBufferSupported() {
  return typeof SharedArrayBuffer !== "undefined";
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/geometryUtils.js
import { BufferAttribute } from "three";
function getVertexCount(geo) {
  return geo.index ? geo.index.count : geo.attributes.position.count;
}
function getTriCount(geo) {
  return getVertexCount(geo) / 3;
}
function getIndexArray(vertexCount, BufferConstructor = ArrayBuffer) {
  if (vertexCount > 65535) {
    return new Uint32Array(new BufferConstructor(4 * vertexCount));
  } else {
    return new Uint16Array(new BufferConstructor(2 * vertexCount));
  }
}
function ensureIndex(geo, options) {
  if (!geo.index) {
    const vertexCount = geo.attributes.position.count;
    const BufferConstructor = options.useSharedArrayBuffer ? SharedArrayBuffer : ArrayBuffer;
    const index = getIndexArray(vertexCount, BufferConstructor);
    geo.setIndex(new BufferAttribute(index, 1));
    for (let i = 0; i < vertexCount; i++) {
      index[i] = i;
    }
  }
}
function getFullPrimitiveRange(geo, range, stride) {
  const primitiveCount = getVertexCount(geo) / stride;
  const drawRange = range ? range : geo.drawRange;
  const start = drawRange.start / stride;
  const end = (drawRange.start + drawRange.count) / stride;
  const offset = Math.max(0, start);
  const count = Math.min(primitiveCount, end) - offset;
  return {
    offset: Math.floor(offset),
    count: Math.floor(count)
  };
}
function getPrimitiveGroupRanges(geo, stride) {
  return geo.groups.map((group) => ({
    offset: group.start / stride,
    count: group.count / stride
  }));
}
function getRootPrimitiveRanges(geo, range, stride) {
  const drawRange = getFullPrimitiveRange(geo, range, stride);
  const primitiveRanges = getPrimitiveGroupRanges(geo, stride);
  if (!primitiveRanges.length) {
    return [drawRange];
  }
  const ranges = [];
  const drawRangeStart = drawRange.offset;
  const drawRangeEnd = drawRange.offset + drawRange.count;
  const primitiveCount = getVertexCount(geo) / stride;
  const events = [];
  for (const group of primitiveRanges) {
    const { offset, count } = group;
    const groupStart = offset;
    const groupCount = isFinite(count) ? count : primitiveCount - offset;
    const groupEnd = offset + groupCount;
    if (groupStart < drawRangeEnd && groupEnd > drawRangeStart) {
      events.push({ pos: Math.max(drawRangeStart, groupStart), isStart: true });
      events.push({ pos: Math.min(drawRangeEnd, groupEnd), isStart: false });
    }
  }
  events.sort((a, b) => {
    if (a.pos !== b.pos) {
      return a.pos - b.pos;
    } else {
      return a.type === "end" ? -1 : 1;
    }
  });
  let activeGroups = 0;
  let lastPos = null;
  for (const event of events) {
    const newPos = event.pos;
    if (activeGroups !== 0 && newPos !== lastPos) {
      ranges.push({
        offset: lastPos,
        count: newPos - lastPos
      });
    }
    activeGroups += event.isStart ? 1 : -1;
    lastPos = newPos;
  }
  return ranges;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/GeometryBVH.js
function generateIndirectBuffer(ranges, useSharedArrayBuffer) {
  const lastRange = ranges[ranges.length - 1];
  const useUint32 = lastRange.offset + lastRange.count > 2 ** 16;
  const length = ranges.reduce((acc, val) => acc + val.count, 0);
  const byteCount = useUint32 ? 4 : 2;
  const buffer = useSharedArrayBuffer ? new SharedArrayBuffer(length * byteCount) : new ArrayBuffer(length * byteCount);
  const indirectBuffer = useUint32 ? new Uint32Array(buffer) : new Uint16Array(buffer);
  let index = 0;
  for (let r = 0; r < ranges.length; r++) {
    const { offset, count } = ranges[r];
    for (let i = 0; i < count; i++) {
      indirectBuffer[index + i] = offset + i;
    }
    index += count;
  }
  return indirectBuffer;
}
var GeometryBVH = class extends BVH {
  /**
   * Whether the BVH was built in indirect mode.
   * @type {boolean}
   * @readonly
   */
  get indirect() {
    return !!this._indirectBuffer;
  }
  get primitiveStride() {
    return null;
  }
  get primitiveBufferStride() {
    return this.indirect ? 1 : this.primitiveStride;
  }
  set primitiveBufferStride(v) {
  }
  get primitiveBuffer() {
    return this.indirect ? this._indirectBuffer : this.geometry.index.array;
  }
  set primitiveBuffer(v) {
  }
  constructor(geometry, options = {}) {
    if (!geometry.isBufferGeometry) {
      throw new Error("BVH: Only BufferGeometries are supported.");
    } else if (geometry.index && geometry.index.isInterleavedBufferAttribute) {
      throw new Error("BVH: InterleavedBufferAttribute is not supported for the index attribute.");
    }
    if (options.useSharedArrayBuffer && !isSharedArrayBufferSupported()) {
      throw new Error("BVH: SharedArrayBuffer is not available.");
    }
    super();
    this.geometry = geometry;
    this.resolvePrimitiveIndex = options.indirect ? (i) => this._indirectBuffer[i] : (i) => i;
    this.primitiveBuffer = null;
    this.primitiveBufferStride = null;
    this._indirectBuffer = null;
    options = {
      ...DEFAULT_OPTIONS,
      ...options
    };
    if (!options[SKIP_GENERATION]) {
      this.init(options);
    }
  }
  init(options) {
    const { geometry, primitiveStride } = this;
    if (options.indirect) {
      const ranges = getRootPrimitiveRanges(geometry, options.range, primitiveStride);
      const indirectBuffer = generateIndirectBuffer(ranges, options.useSharedArrayBuffer);
      this._indirectBuffer = indirectBuffer;
    } else {
      ensureIndex(geometry, options);
    }
    super.init(options);
    if (!geometry.boundingBox && options.setBoundingBox) {
      geometry.boundingBox = this.getBoundingBox(new Box34());
    }
  }
  // Abstract methods to be implemented by subclasses
  getRootRanges(range) {
    if (this.indirect) {
      return [{ offset: 0, count: this._indirectBuffer.length }];
    } else {
      return getRootPrimitiveRanges(this.geometry, range, this.primitiveStride);
    }
  }
  raycastObject3D() {
    throw new Error("BVH: raycastObject3D() not implemented");
  }
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/MeshBVH.js
import { BufferAttribute as BufferAttribute2, FrontSide, Ray, Vector3 as Vector310, Matrix4 as Matrix47 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/OrientedBox.js
import { Vector3 as Vector34, Matrix4 as Matrix42, Line3 as Line33 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/SeparatingAxisBounds.js
import { Vector3 } from "three";
var SeparatingAxisBounds = class {
  constructor() {
    this.min = Infinity;
    this.max = -Infinity;
  }
  setFromPointsField(points, field) {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0, l = points.length; i < l; i++) {
      const p = points[i];
      const val = p[field];
      min = val < min ? val : min;
      max = val > max ? val : max;
    }
    this.min = min;
    this.max = max;
  }
  setFromPoints(axis, points) {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0, l = points.length; i < l; i++) {
      const p = points[i];
      const val = axis.dot(p);
      min = val < min ? val : min;
      max = val > max ? val : max;
    }
    this.min = min;
    this.max = max;
  }
  isSeparated(other) {
    return this.min > other.max || other.min > this.max;
  }
};
SeparatingAxisBounds.prototype.setFromBox = /* @__PURE__ */ (function() {
  const p = /* @__PURE__ */ new Vector3();
  return function setFromBox(axis, box) {
    const boxMin = box.min;
    const boxMax = box.max;
    let min = Infinity;
    let max = -Infinity;
    for (let x = 0; x <= 1; x++) {
      for (let y = 0; y <= 1; y++) {
        for (let z = 0; z <= 1; z++) {
          p.x = boxMin.x * x + boxMax.x * (1 - x);
          p.y = boxMin.y * y + boxMax.y * (1 - y);
          p.z = boxMin.z * z + boxMax.z * (1 - z);
          const val = axis.dot(p);
          min = Math.min(val, min);
          max = Math.max(val, max);
        }
      }
    }
    this.min = min;
    this.max = max;
  };
})();

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/ExtendedTriangle.js
import { Triangle, Vector3 as Vector33, Vector2 as Vector22, Line3 as Line32, Plane as Plane2 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/MathUtilities.js
import { Vector3 as Vector32, Vector2, Plane, Line3 } from "three";
var closestPointLineToLine = /* @__PURE__ */ (function() {
  const dir1 = /* @__PURE__ */ new Vector32();
  const dir2 = /* @__PURE__ */ new Vector32();
  const v02 = /* @__PURE__ */ new Vector32();
  return function closestPointLineToLine2(l1, l2, result) {
    const v0 = l1.start;
    const v10 = dir1;
    const v2 = l2.start;
    const v32 = dir2;
    v02.subVectors(v0, v2);
    dir1.subVectors(l1.end, l1.start);
    dir2.subVectors(l2.end, l2.start);
    const d0232 = v02.dot(v32);
    const d3210 = v32.dot(v10);
    const d3232 = v32.dot(v32);
    const d0210 = v02.dot(v10);
    const d1010 = v10.dot(v10);
    const denom = d1010 * d3232 - d3210 * d3210;
    let d, d2;
    if (denom !== 0) {
      d = (d0232 * d3210 - d0210 * d3232) / denom;
    } else {
      d = 0;
    }
    d2 = (d0232 + d * d3210) / d3232;
    result.x = d;
    result.y = d2;
  };
})();
var closestPointsSegmentToSegment = /* @__PURE__ */ (function() {
  const paramResult = /* @__PURE__ */ new Vector2();
  const temp14 = /* @__PURE__ */ new Vector32();
  const temp23 = /* @__PURE__ */ new Vector32();
  return function closestPointsSegmentToSegment2(l1, l2, target1, target2) {
    closestPointLineToLine(l1, l2, paramResult);
    let d = paramResult.x;
    let d2 = paramResult.y;
    if (d >= 0 && d <= 1 && d2 >= 0 && d2 <= 1) {
      l1.at(d, target1);
      l2.at(d2, target2);
      return;
    } else if (d >= 0 && d <= 1) {
      if (d2 < 0) {
        l2.at(0, target2);
      } else {
        l2.at(1, target2);
      }
      l1.closestPointToPoint(target2, true, target1);
      return;
    } else if (d2 >= 0 && d2 <= 1) {
      if (d < 0) {
        l1.at(0, target1);
      } else {
        l1.at(1, target1);
      }
      l2.closestPointToPoint(target1, true, target2);
      return;
    } else {
      let p;
      if (d < 0) {
        p = l1.start;
      } else {
        p = l1.end;
      }
      let p2;
      if (d2 < 0) {
        p2 = l2.start;
      } else {
        p2 = l2.end;
      }
      const closestPoint = temp14;
      const closestPoint2 = temp23;
      l1.closestPointToPoint(p2, true, temp14);
      l2.closestPointToPoint(p, true, temp23);
      if (closestPoint.distanceToSquared(p2) <= closestPoint2.distanceToSquared(p)) {
        target1.copy(closestPoint);
        target2.copy(p2);
        return;
      } else {
        target1.copy(p);
        target2.copy(closestPoint2);
        return;
      }
    }
  };
})();
var sphereIntersectTriangle = /* @__PURE__ */ (function() {
  const closestPointTemp = /* @__PURE__ */ new Vector32();
  const projectedPointTemp = /* @__PURE__ */ new Vector32();
  const planeTemp = /* @__PURE__ */ new Plane();
  const lineTemp = /* @__PURE__ */ new Line3();
  return function sphereIntersectTriangle2(sphere, triangle4) {
    const { radius, center } = sphere;
    const { a, b, c } = triangle4;
    lineTemp.start = a;
    lineTemp.end = b;
    const closestPoint1 = lineTemp.closestPointToPoint(center, true, closestPointTemp);
    if (closestPoint1.distanceTo(center) <= radius) return true;
    lineTemp.start = a;
    lineTemp.end = c;
    const closestPoint2 = lineTemp.closestPointToPoint(center, true, closestPointTemp);
    if (closestPoint2.distanceTo(center) <= radius) return true;
    lineTemp.start = b;
    lineTemp.end = c;
    const closestPoint3 = lineTemp.closestPointToPoint(center, true, closestPointTemp);
    if (closestPoint3.distanceTo(center) <= radius) return true;
    const plane = triangle4.getPlane(planeTemp);
    const dp = Math.abs(plane.distanceToPoint(center));
    if (dp <= radius) {
      const pp = plane.projectPoint(center, projectedPointTemp);
      const cp = triangle4.containsPoint(pp);
      if (cp) return true;
    }
    return false;
  };
})();

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/ExtendedTriangle.js
var componentKeys = ["x", "y", "z"];
var ZERO_EPSILON = 1e-15;
var ZERO_EPSILON_SQR = ZERO_EPSILON * ZERO_EPSILON;
function isNearZero(value) {
  return Math.abs(value) < ZERO_EPSILON;
}
var ExtendedTriangle = class extends Triangle {
  constructor(...args) {
    super(...args);
    this.isExtendedTriangle = true;
    this.satAxes = new Array(4).fill().map(() => new Vector33());
    this.satBounds = new Array(4).fill().map(() => new SeparatingAxisBounds());
    this.points = [this.a, this.b, this.c];
    this.plane = new Plane2();
    this.isDegenerateIntoSegment = false;
    this.isDegenerateIntoPoint = false;
    this.degenerateSegment = new Line32();
    this.needsUpdate = true;
  }
  /**
   * Returns whether the triangle intersects the given sphere.
   * @param {Sphere} sphere
   * @returns {boolean}
   */
  intersectsSphere(sphere) {
    return sphereIntersectTriangle(sphere, this);
  }
  update() {
    const a = this.a;
    const b = this.b;
    const c = this.c;
    const points = this.points;
    const satAxes = this.satAxes;
    const satBounds = this.satBounds;
    const axis0 = satAxes[0];
    const sab0 = satBounds[0];
    this.getNormal(axis0);
    sab0.setFromPoints(axis0, points);
    const axis1 = satAxes[1];
    const sab1 = satBounds[1];
    axis1.subVectors(a, b);
    sab1.setFromPoints(axis1, points);
    const axis2 = satAxes[2];
    const sab2 = satBounds[2];
    axis2.subVectors(b, c);
    sab2.setFromPoints(axis2, points);
    const axis3 = satAxes[3];
    const sab3 = satBounds[3];
    axis3.subVectors(c, a);
    sab3.setFromPoints(axis3, points);
    const lengthAB = axis1.length();
    const lengthBC = axis2.length();
    const lengthCA = axis3.length();
    this.isDegenerateIntoPoint = false;
    this.isDegenerateIntoSegment = false;
    if (lengthAB < ZERO_EPSILON) {
      if (lengthBC < ZERO_EPSILON || lengthCA < ZERO_EPSILON) {
        this.isDegenerateIntoPoint = true;
      } else {
        this.isDegenerateIntoSegment = true;
        this.degenerateSegment.start.copy(a);
        this.degenerateSegment.end.copy(c);
      }
    } else if (lengthBC < ZERO_EPSILON) {
      if (lengthCA < ZERO_EPSILON) {
        this.isDegenerateIntoPoint = true;
      } else {
        this.isDegenerateIntoSegment = true;
        this.degenerateSegment.start.copy(b);
        this.degenerateSegment.end.copy(a);
      }
    } else if (lengthCA < ZERO_EPSILON) {
      this.isDegenerateIntoSegment = true;
      this.degenerateSegment.start.copy(c);
      this.degenerateSegment.end.copy(b);
    }
    this.plane.setFromNormalAndCoplanarPoint(axis0, a);
    this.needsUpdate = false;
  }
};
ExtendedTriangle.prototype.closestPointToSegment = /* @__PURE__ */ (function() {
  const point1 = /* @__PURE__ */ new Vector33();
  const point2 = /* @__PURE__ */ new Vector33();
  const edge = /* @__PURE__ */ new Line32();
  return function distanceToSegment(segment, target1 = null, target2 = null) {
    if (this.needsUpdate) {
      this.update();
    }
    const { start, end } = segment;
    const points = this.points;
    let distSq;
    let closestDistanceSq = Infinity;
    const startDist = this.plane.distanceToPoint(start);
    const endDist = this.plane.distanceToPoint(end);
    if (startDist * endDist < 0 && this.plane.intersectLine(segment, point1) !== null && this.containsPoint(point1)) {
      if (target1) target1.copy(point1);
      if (target2) target2.copy(point1);
      return 0;
    }
    for (let i = 0; i < 3; i++) {
      const nexti = (i + 1) % 3;
      edge.start.copy(points[i]);
      edge.end.copy(points[nexti]);
      closestPointsSegmentToSegment(edge, segment, point1, point2);
      distSq = point1.distanceToSquared(point2);
      if (distSq < closestDistanceSq) {
        closestDistanceSq = distSq;
        if (target1) target1.copy(point1);
        if (target2) target2.copy(point2);
      }
    }
    this.closestPointToPoint(start, point1);
    distSq = start.distanceToSquared(point1);
    if (distSq < closestDistanceSq) {
      closestDistanceSq = distSq;
      if (target1) target1.copy(point1);
      if (target2) target2.copy(start);
    }
    this.closestPointToPoint(end, point1);
    distSq = end.distanceToSquared(point1);
    if (distSq < closestDistanceSq) {
      closestDistanceSq = distSq;
      if (target1) target1.copy(point1);
      if (target2) target2.copy(end);
    }
    return Math.sqrt(closestDistanceSq);
  };
})();
ExtendedTriangle.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const saTri2 = /* @__PURE__ */ new ExtendedTriangle();
  const cachedSatBounds = /* @__PURE__ */ new SeparatingAxisBounds();
  const cachedSatBounds2 = /* @__PURE__ */ new SeparatingAxisBounds();
  const tmpVec = /* @__PURE__ */ new Vector33();
  const dir1 = /* @__PURE__ */ new Vector33();
  const dir2 = /* @__PURE__ */ new Vector33();
  const tempDir = /* @__PURE__ */ new Vector33();
  const edge1 = /* @__PURE__ */ new Line32();
  const edge2 = /* @__PURE__ */ new Line32();
  const tempPoint = /* @__PURE__ */ new Vector33();
  const bounds1 = /* @__PURE__ */ new Vector22();
  const bounds2 = /* @__PURE__ */ new Vector22();
  function coplanarIntersectsTriangle(self, other, target, suppressLog) {
    const planeNormal = tmpVec;
    if (!self.isDegenerateIntoPoint && !self.isDegenerateIntoSegment) {
      planeNormal.copy(self.plane.normal);
    } else {
      planeNormal.copy(other.plane.normal);
    }
    const satBounds1 = self.satBounds;
    const satAxes1 = self.satAxes;
    for (let i = 1; i < 4; i++) {
      const sb = satBounds1[i];
      const sa = satAxes1[i];
      cachedSatBounds.setFromPoints(sa, other.points);
      if (sb.isSeparated(cachedSatBounds)) return false;
      tempDir.copy(planeNormal).cross(sa);
      cachedSatBounds.setFromPoints(tempDir, self.points);
      cachedSatBounds2.setFromPoints(tempDir, other.points);
      if (cachedSatBounds.isSeparated(cachedSatBounds2)) return false;
    }
    const satBounds2 = other.satBounds;
    const satAxes2 = other.satAxes;
    for (let i = 1; i < 4; i++) {
      const sb = satBounds2[i];
      const sa = satAxes2[i];
      cachedSatBounds.setFromPoints(sa, self.points);
      if (sb.isSeparated(cachedSatBounds)) return false;
      tempDir.crossVectors(planeNormal, sa);
      cachedSatBounds.setFromPoints(tempDir, self.points);
      cachedSatBounds2.setFromPoints(tempDir, other.points);
      if (cachedSatBounds.isSeparated(cachedSatBounds2)) return false;
    }
    if (target) {
      if (!suppressLog) {
        console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0.");
      }
      target.start.set(0, 0, 0);
      target.end.set(0, 0, 0);
    }
    return true;
  }
  function findSingleBounds(a, b, c, aProj, bProj, cProj, aDist, bDist, cDist, bounds, edge) {
    let t = aDist / (aDist - bDist);
    bounds.x = aProj + (bProj - aProj) * t;
    edge.start.subVectors(b, a).multiplyScalar(t).add(a);
    t = aDist / (aDist - cDist);
    bounds.y = aProj + (cProj - aProj) * t;
    edge.end.subVectors(c, a).multiplyScalar(t).add(a);
  }
  function findIntersectionLineBounds(self, aProj, bProj, cProj, abDist, acDist, aDist, bDist, cDist, bounds, edge) {
    if (abDist > 0) {
      findSingleBounds(self.c, self.a, self.b, cProj, aProj, bProj, cDist, aDist, bDist, bounds, edge);
    } else if (acDist > 0) {
      findSingleBounds(self.b, self.a, self.c, bProj, aProj, cProj, bDist, aDist, cDist, bounds, edge);
    } else if (bDist * cDist > 0 || aDist != 0) {
      findSingleBounds(self.a, self.b, self.c, aProj, bProj, cProj, aDist, bDist, cDist, bounds, edge);
    } else if (bDist != 0) {
      findSingleBounds(self.b, self.a, self.c, bProj, aProj, cProj, bDist, aDist, cDist, bounds, edge);
    } else if (cDist != 0) {
      findSingleBounds(self.c, self.a, self.b, cProj, aProj, bProj, cDist, aDist, bDist, bounds, edge);
    } else {
      return true;
    }
    return false;
  }
  function intersectTriangleSegment(triangle4, degenerateTriangle, target, suppressLog) {
    const segment = degenerateTriangle.degenerateSegment;
    const startDist = triangle4.plane.distanceToPoint(segment.start);
    const endDist = triangle4.plane.distanceToPoint(segment.end);
    if (isNearZero(startDist)) {
      if (isNearZero(endDist)) {
        return coplanarIntersectsTriangle(triangle4, degenerateTriangle, target, suppressLog);
      } else {
        if (target) {
          target.start.copy(segment.start);
          target.end.copy(segment.start);
        }
        return triangle4.containsPoint(segment.start);
      }
    } else if (isNearZero(endDist)) {
      if (target) {
        target.start.copy(segment.end);
        target.end.copy(segment.end);
      }
      return triangle4.containsPoint(segment.end);
    } else {
      if (triangle4.plane.intersectLine(segment, tmpVec) != null) {
        if (target) {
          target.start.copy(tmpVec);
          target.end.copy(tmpVec);
        }
        return triangle4.containsPoint(tmpVec);
      } else {
        return false;
      }
    }
  }
  function intersectTrianglePoint(triangle4, degenerateTriangle, target) {
    const point = degenerateTriangle.a;
    if (isNearZero(triangle4.plane.distanceToPoint(point)) && triangle4.containsPoint(point)) {
      if (target) {
        target.start.copy(point);
        target.end.copy(point);
      }
      return true;
    } else {
      return false;
    }
  }
  function intersectSegmentPoint(segmentTri, pointTri, target) {
    const segment = segmentTri.degenerateSegment;
    const point = pointTri.a;
    segment.closestPointToPoint(point, true, tmpVec);
    if (point.distanceToSquared(tmpVec) < ZERO_EPSILON_SQR) {
      if (target) {
        target.start.copy(point);
        target.end.copy(point);
      }
      return true;
    } else {
      return false;
    }
  }
  function handleDegenerateCases(self, other, target, suppressLog) {
    if (self.isDegenerateIntoSegment) {
      if (other.isDegenerateIntoSegment) {
        const segment1 = self.degenerateSegment;
        const segment2 = other.degenerateSegment;
        const delta1 = dir1;
        const delta2 = dir2;
        segment1.delta(delta1);
        segment2.delta(delta2);
        const startDelta = tmpVec.subVectors(segment2.start, segment1.start);
        const denom = delta1.x * delta2.y - delta1.y * delta2.x;
        if (isNearZero(denom)) {
          return false;
        }
        const t = (startDelta.x * delta2.y - startDelta.y * delta2.x) / denom;
        const u = -(delta1.x * startDelta.y - delta1.y * startDelta.x) / denom;
        if (t < 0 || t > 1 || u < 0 || u > 1) {
          return false;
        }
        const z1 = segment1.start.z + delta1.z * t;
        const z2 = segment2.start.z + delta2.z * u;
        if (isNearZero(z1 - z2)) {
          if (target) {
            target.start.copy(segment1.start).addScaledVector(delta1, t);
            target.end.copy(segment1.start).addScaledVector(delta1, t);
          }
          return true;
        } else {
          return false;
        }
      } else if (other.isDegenerateIntoPoint) {
        return intersectSegmentPoint(self, other, target);
      } else {
        return intersectTriangleSegment(other, self, target, suppressLog);
      }
    } else if (self.isDegenerateIntoPoint) {
      if (other.isDegenerateIntoPoint) {
        if (other.a.distanceToSquared(self.a) < ZERO_EPSILON_SQR) {
          if (target) {
            target.start.copy(self.a);
            target.end.copy(self.a);
          }
          return true;
        } else {
          return false;
        }
      } else if (other.isDegenerateIntoSegment) {
        return intersectSegmentPoint(other, self, target);
      } else {
        return intersectTrianglePoint(other, self, target);
      }
    } else {
      if (other.isDegenerateIntoPoint) {
        return intersectTrianglePoint(self, other, target);
      } else if (other.isDegenerateIntoSegment) {
        return intersectTriangleSegment(self, other, target, suppressLog);
      }
    }
  }
  return function intersectsTriangle(other, target = null, suppressLog = false) {
    if (this.needsUpdate) {
      this.update();
    }
    if (!other.isExtendedTriangle) {
      saTri2.copy(other);
      saTri2.update();
      other = saTri2;
    } else if (other.needsUpdate) {
      other.update();
    }
    const res = handleDegenerateCases(this, other, target, suppressLog);
    if (res !== void 0) {
      return res;
    }
    const plane1 = this.plane;
    const plane2 = other.plane;
    let a1Dist = plane2.distanceToPoint(this.a);
    let b1Dist = plane2.distanceToPoint(this.b);
    let c1Dist = plane2.distanceToPoint(this.c);
    if (isNearZero(a1Dist))
      a1Dist = 0;
    if (isNearZero(b1Dist))
      b1Dist = 0;
    if (isNearZero(c1Dist))
      c1Dist = 0;
    const a1b1Dist = a1Dist * b1Dist;
    const a1c1Dist = a1Dist * c1Dist;
    if (a1b1Dist > 0 && a1c1Dist > 0) {
      return false;
    }
    let a2Dist = plane1.distanceToPoint(other.a);
    let b2Dist = plane1.distanceToPoint(other.b);
    let c2Dist = plane1.distanceToPoint(other.c);
    if (isNearZero(a2Dist))
      a2Dist = 0;
    if (isNearZero(b2Dist))
      b2Dist = 0;
    if (isNearZero(c2Dist))
      c2Dist = 0;
    const a2b2Dist = a2Dist * b2Dist;
    const a2c2Dist = a2Dist * c2Dist;
    if (a2b2Dist > 0 && a2c2Dist > 0) {
      return false;
    }
    dir1.copy(plane1.normal);
    dir2.copy(plane2.normal);
    const intersectionLine = dir1.cross(dir2);
    let componentIndex = 0;
    let maxComponent = Math.abs(intersectionLine.x);
    const comp1 = Math.abs(intersectionLine.y);
    if (comp1 > maxComponent) {
      maxComponent = comp1;
      componentIndex = 1;
    }
    const comp2 = Math.abs(intersectionLine.z);
    if (comp2 > maxComponent) {
      componentIndex = 2;
    }
    const key = componentKeys[componentIndex];
    const a1Proj = this.a[key];
    const b1Proj = this.b[key];
    const c1Proj = this.c[key];
    const a2Proj = other.a[key];
    const b2Proj = other.b[key];
    const c2Proj = other.c[key];
    if (findIntersectionLineBounds(this, a1Proj, b1Proj, c1Proj, a1b1Dist, a1c1Dist, a1Dist, b1Dist, c1Dist, bounds1, edge1)) {
      return coplanarIntersectsTriangle(this, other, target, suppressLog);
    }
    if (findIntersectionLineBounds(other, a2Proj, b2Proj, c2Proj, a2b2Dist, a2c2Dist, a2Dist, b2Dist, c2Dist, bounds2, edge2)) {
      return coplanarIntersectsTriangle(this, other, target, suppressLog);
    }
    if (bounds1.y < bounds1.x) {
      const tmp = bounds1.y;
      bounds1.y = bounds1.x;
      bounds1.x = tmp;
      tempPoint.copy(edge1.start);
      edge1.start.copy(edge1.end);
      edge1.end.copy(tempPoint);
    }
    if (bounds2.y < bounds2.x) {
      const tmp = bounds2.y;
      bounds2.y = bounds2.x;
      bounds2.x = tmp;
      tempPoint.copy(edge2.start);
      edge2.start.copy(edge2.end);
      edge2.end.copy(tempPoint);
    }
    if (bounds1.y < bounds2.x || bounds2.y < bounds1.x) {
      return false;
    }
    if (target) {
      if (bounds2.x > bounds1.x) {
        target.start.copy(edge2.start);
      } else {
        target.start.copy(edge1.start);
      }
      if (bounds2.y < bounds1.y) {
        target.end.copy(edge2.end);
      } else {
        target.end.copy(edge1.end);
      }
    }
    return true;
  };
})();
ExtendedTriangle.prototype.distanceToPoint = /* @__PURE__ */ (function() {
  const target = /* @__PURE__ */ new Vector33();
  return function distanceToPoint(point) {
    this.closestPointToPoint(point, target);
    return point.distanceTo(target);
  };
})();
ExtendedTriangle.prototype.distanceToTriangle = /* @__PURE__ */ (function() {
  const point = /* @__PURE__ */ new Vector33();
  const point2 = /* @__PURE__ */ new Vector33();
  const cornerFields = ["a", "b", "c"];
  const line1 = /* @__PURE__ */ new Line32();
  const line2 = /* @__PURE__ */ new Line32();
  return function distanceToTriangle(other, target1 = null, target2 = null) {
    const lineTarget = target1 || target2 ? line1 : null;
    if (this.intersectsTriangle(other, lineTarget, true)) {
      if (target1 || target2) {
        if (target1) lineTarget.getCenter(target1);
        if (target2) lineTarget.getCenter(target2);
      }
      return 0;
    }
    let closestDistanceSq = Infinity;
    for (let i = 0; i < 3; i++) {
      let dist;
      const field = cornerFields[i];
      const otherVec = other[field];
      this.closestPointToPoint(otherVec, point);
      dist = otherVec.distanceToSquared(point);
      if (dist < closestDistanceSq) {
        closestDistanceSq = dist;
        if (target1) target1.copy(point);
        if (target2) target2.copy(otherVec);
      }
      const thisVec = this[field];
      other.closestPointToPoint(thisVec, point);
      dist = thisVec.distanceToSquared(point);
      if (dist < closestDistanceSq) {
        closestDistanceSq = dist;
        if (target1) target1.copy(thisVec);
        if (target2) target2.copy(point);
      }
    }
    for (let i = 0; i < 3; i++) {
      const f11 = cornerFields[i];
      const f12 = cornerFields[(i + 1) % 3];
      line1.set(this[f11], this[f12]);
      for (let i2 = 0; i2 < 3; i2++) {
        const f21 = cornerFields[i2];
        const f22 = cornerFields[(i2 + 1) % 3];
        line2.set(other[f21], other[f22]);
        closestPointsSegmentToSegment(line1, line2, point, point2);
        const dist = point.distanceToSquared(point2);
        if (dist < closestDistanceSq) {
          closestDistanceSq = dist;
          if (target1) target1.copy(point);
          if (target2) target2.copy(point2);
        }
      }
    }
    return Math.sqrt(closestDistanceSq);
  };
})();

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/OrientedBox.js
var OrientedBox = class {
  constructor(min, max, matrix) {
    this.isOrientedBox = true;
    this.min = new Vector34();
    this.max = new Vector34();
    this.matrix = new Matrix42();
    this.invMatrix = new Matrix42();
    this.points = new Array(8).fill().map(() => new Vector34());
    this.satAxes = new Array(3).fill().map(() => new Vector34());
    this.satBounds = new Array(3).fill().map(() => new SeparatingAxisBounds());
    this.alignedSatBounds = new Array(3).fill().map(() => new SeparatingAxisBounds());
    this.needsUpdate = false;
    if (min) this.min.copy(min);
    if (max) this.max.copy(max);
    if (matrix) this.matrix.copy(matrix);
  }
  /**
   * Sets the oriented box parameters.
   * @param {Vector3} min
   * @param {Vector3} max
   * @param {Matrix4} matrix
   */
  set(min, max, matrix) {
    this.min.copy(min);
    this.max.copy(max);
    this.matrix.copy(matrix);
    this.needsUpdate = true;
  }
  copy(other) {
    this.min.copy(other.min);
    this.max.copy(other.max);
    this.matrix.copy(other.matrix);
    this.needsUpdate = true;
  }
};
OrientedBox.prototype.update = /* @__PURE__ */ (function() {
  return function update() {
    const matrix = this.matrix;
    const min = this.min;
    const max = this.max;
    const points = this.points;
    for (let x = 0; x <= 1; x++) {
      for (let y = 0; y <= 1; y++) {
        for (let z = 0; z <= 1; z++) {
          const i = (1 << 0) * x | (1 << 1) * y | (1 << 2) * z;
          const v = points[i];
          v.x = x ? max.x : min.x;
          v.y = y ? max.y : min.y;
          v.z = z ? max.z : min.z;
          v.applyMatrix4(matrix);
        }
      }
    }
    const satBounds = this.satBounds;
    const satAxes = this.satAxes;
    const minVec = points[0];
    for (let i = 0; i < 3; i++) {
      const axis = satAxes[i];
      const sb = satBounds[i];
      const index = 1 << i;
      const pi = points[index];
      axis.subVectors(minVec, pi);
      sb.setFromPoints(axis, points);
    }
    const alignedSatBounds = this.alignedSatBounds;
    alignedSatBounds[0].setFromPointsField(points, "x");
    alignedSatBounds[1].setFromPointsField(points, "y");
    alignedSatBounds[2].setFromPointsField(points, "z");
    this.invMatrix.copy(this.matrix).invert();
    this.needsUpdate = false;
  };
})();
OrientedBox.prototype.intersectsBox = /* @__PURE__ */ (function() {
  const aabbBounds = /* @__PURE__ */ new SeparatingAxisBounds();
  return function intersectsBox(box) {
    if (this.needsUpdate) {
      this.update();
    }
    const min = box.min;
    const max = box.max;
    const satBounds = this.satBounds;
    const satAxes = this.satAxes;
    const alignedSatBounds = this.alignedSatBounds;
    aabbBounds.min = min.x;
    aabbBounds.max = max.x;
    if (alignedSatBounds[0].isSeparated(aabbBounds)) return false;
    aabbBounds.min = min.y;
    aabbBounds.max = max.y;
    if (alignedSatBounds[1].isSeparated(aabbBounds)) return false;
    aabbBounds.min = min.z;
    aabbBounds.max = max.z;
    if (alignedSatBounds[2].isSeparated(aabbBounds)) return false;
    for (let i = 0; i < 3; i++) {
      const axis = satAxes[i];
      const sb = satBounds[i];
      aabbBounds.setFromBox(axis, box);
      if (sb.isSeparated(aabbBounds)) return false;
    }
    return true;
  };
})();
OrientedBox.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const saTri = /* @__PURE__ */ new ExtendedTriangle();
  const pointsArr = /* @__PURE__ */ new Array(3);
  const cachedSatBounds = /* @__PURE__ */ new SeparatingAxisBounds();
  const cachedSatBounds2 = /* @__PURE__ */ new SeparatingAxisBounds();
  const cachedAxis = /* @__PURE__ */ new Vector34();
  return function intersectsTriangle(triangle4) {
    if (this.needsUpdate) {
      this.update();
    }
    if (!triangle4.isExtendedTriangle) {
      saTri.copy(triangle4);
      saTri.update();
      triangle4 = saTri;
    } else if (triangle4.needsUpdate) {
      triangle4.update();
    }
    const satBounds = this.satBounds;
    const satAxes = this.satAxes;
    pointsArr[0] = triangle4.a;
    pointsArr[1] = triangle4.b;
    pointsArr[2] = triangle4.c;
    for (let i = 0; i < 3; i++) {
      const sb = satBounds[i];
      const sa = satAxes[i];
      cachedSatBounds.setFromPoints(sa, pointsArr);
      if (sb.isSeparated(cachedSatBounds)) return false;
    }
    const triSatBounds = triangle4.satBounds;
    const triSatAxes = triangle4.satAxes;
    const points = this.points;
    for (let i = 0; i < 3; i++) {
      const sb = triSatBounds[i];
      const sa = triSatAxes[i];
      cachedSatBounds.setFromPoints(sa, points);
      if (sb.isSeparated(cachedSatBounds)) return false;
    }
    for (let i = 0; i < 3; i++) {
      const sa1 = satAxes[i];
      for (let i2 = 0; i2 < 4; i2++) {
        const sa2 = triSatAxes[i2];
        cachedAxis.crossVectors(sa1, sa2);
        cachedSatBounds.setFromPoints(cachedAxis, pointsArr);
        cachedSatBounds2.setFromPoints(cachedAxis, points);
        if (cachedSatBounds.isSeparated(cachedSatBounds2)) return false;
      }
    }
    return true;
  };
})();
OrientedBox.prototype.closestPointToPoint = /* @__PURE__ */ (function() {
  return function closestPointToPoint2(point, target1) {
    if (this.needsUpdate) {
      this.update();
    }
    target1.copy(point).applyMatrix4(this.invMatrix).clamp(this.min, this.max).applyMatrix4(this.matrix);
    return target1;
  };
})();
OrientedBox.prototype.distanceToPoint = (function() {
  const target = new Vector34();
  return function distanceToPoint(point) {
    this.closestPointToPoint(point, target);
    return point.distanceTo(target);
  };
})();
OrientedBox.prototype.distanceToBox = /* @__PURE__ */ (function() {
  const xyzFields = ["x", "y", "z"];
  const segments1 = /* @__PURE__ */ new Array(12).fill().map(() => new Line33());
  const segments2 = /* @__PURE__ */ new Array(12).fill().map(() => new Line33());
  const point1 = /* @__PURE__ */ new Vector34();
  const point2 = /* @__PURE__ */ new Vector34();
  return function distanceToBox(box, threshold = 0, target1 = null, target2 = null) {
    if (this.needsUpdate) {
      this.update();
    }
    if (this.intersectsBox(box)) {
      if (target1 || target2) {
        box.getCenter(point2);
        this.closestPointToPoint(point2, point1);
        box.closestPointToPoint(point1, point2);
        if (target1) target1.copy(point1);
        if (target2) target2.copy(point2);
      }
      return 0;
    }
    const threshold2 = threshold * threshold;
    const min = box.min;
    const max = box.max;
    const points = this.points;
    let closestDistanceSq = Infinity;
    for (let i = 0; i < 8; i++) {
      const p = points[i];
      point2.copy(p).clamp(min, max);
      const dist = p.distanceToSquared(point2);
      if (dist < closestDistanceSq) {
        closestDistanceSq = dist;
        if (target1) target1.copy(p);
        if (target2) target2.copy(point2);
        if (dist < threshold2) return Math.sqrt(dist);
      }
    }
    let count = 0;
    for (let i = 0; i < 3; i++) {
      for (let i1 = 0; i1 <= 1; i1++) {
        for (let i2 = 0; i2 <= 1; i2++) {
          const nextIndex = (i + 1) % 3;
          const nextIndex2 = (i + 2) % 3;
          const index = i1 << nextIndex | i2 << nextIndex2;
          const index2 = 1 << i | i1 << nextIndex | i2 << nextIndex2;
          const p1 = points[index];
          const p2 = points[index2];
          const line1 = segments1[count];
          line1.set(p1, p2);
          const f1 = xyzFields[i];
          const f2 = xyzFields[nextIndex];
          const f3 = xyzFields[nextIndex2];
          const line2 = segments2[count];
          const start = line2.start;
          const end = line2.end;
          start[f1] = min[f1];
          start[f2] = i1 ? min[f2] : max[f2];
          start[f3] = i2 ? min[f3] : max[f3];
          end[f1] = max[f1];
          end[f2] = i1 ? min[f2] : max[f2];
          end[f3] = i2 ? min[f3] : max[f3];
          count++;
        }
      }
    }
    for (let x = 0; x <= 1; x++) {
      for (let y = 0; y <= 1; y++) {
        for (let z = 0; z <= 1; z++) {
          point2.x = x ? max.x : min.x;
          point2.y = y ? max.y : min.y;
          point2.z = z ? max.z : min.z;
          this.closestPointToPoint(point2, point1);
          const dist = point2.distanceToSquared(point1);
          if (dist < closestDistanceSq) {
            closestDistanceSq = dist;
            if (target1) target1.copy(point1);
            if (target2) target2.copy(point2);
            if (dist < threshold2) return Math.sqrt(dist);
          }
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const l1 = segments1[i];
      for (let i2 = 0; i2 < 12; i2++) {
        const l2 = segments2[i2];
        closestPointsSegmentToSegment(l1, l2, point1, point2);
        const dist = point1.distanceToSquared(point2);
        if (dist < closestDistanceSq) {
          closestDistanceSq = dist;
          if (target1) target1.copy(point1);
          if (target2) target2.copy(point2);
          if (dist < threshold2) return Math.sqrt(dist);
        }
      }
    }
    return Math.sqrt(closestDistanceSq);
  };
})();

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/ExtendedTrianglePool.js
var ExtendedTrianglePoolBase = class extends PrimitivePool {
  constructor() {
    super(() => new ExtendedTriangle());
  }
};
var ExtendedTrianglePool = /* @__PURE__ */ new ExtendedTrianglePoolBase();

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/closestPointToPoint.js
import { Vector3 as Vector35 } from "three";
var temp = /* @__PURE__ */ new Vector35();
var temp1 = /* @__PURE__ */ new Vector35();
function closestPointToPoint(bvh, point, target = {}, minThreshold = 0, maxThreshold = Infinity) {
  const minThresholdSq = minThreshold * minThreshold;
  const maxThresholdSq = maxThreshold * maxThreshold;
  let closestDistanceSq = Infinity;
  let closestDistanceTriIndex = null;
  bvh.shapecast(
    {
      boundsTraverseOrder: (box) => {
        temp.copy(point).clamp(box.min, box.max);
        return temp.distanceToSquared(point);
      },
      intersectsBounds: (box, isLeaf, score) => {
        return score < closestDistanceSq && score < maxThresholdSq;
      },
      intersectsTriangle: (tri, triIndex) => {
        tri.closestPointToPoint(point, temp);
        const distSq = point.distanceToSquared(temp);
        if (distSq < closestDistanceSq) {
          temp1.copy(temp);
          closestDistanceSq = distSq;
          closestDistanceTriIndex = triIndex;
        }
        if (distSq < minThresholdSq) {
          return true;
        } else {
          return false;
        }
      }
    }
  );
  if (closestDistanceSq === Infinity) return null;
  const closestDistance = Math.sqrt(closestDistanceSq);
  if (!target.point) target.point = temp1.clone();
  else target.point.copy(temp1);
  target.distance = closestDistance, target.faceIndex = closestDistanceTriIndex;
  return target;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/ThreeRayIntersectUtilities.js
import { Vector3 as Vector36, Vector2 as Vector23, Triangle as Triangle2, DoubleSide, BackSide, REVISION } from "three";
var IS_GT_REVISION_169 = parseInt(REVISION) >= 169;
var IS_LT_REVISION_161 = parseInt(REVISION) <= 161;
var _vA = /* @__PURE__ */ new Vector36();
var _vB = /* @__PURE__ */ new Vector36();
var _vC = /* @__PURE__ */ new Vector36();
var _uvA = /* @__PURE__ */ new Vector23();
var _uvB = /* @__PURE__ */ new Vector23();
var _uvC = /* @__PURE__ */ new Vector23();
var _normalA = /* @__PURE__ */ new Vector36();
var _normalB = /* @__PURE__ */ new Vector36();
var _normalC = /* @__PURE__ */ new Vector36();
var _intersectionPoint = /* @__PURE__ */ new Vector36();
function checkIntersection(ray, pA, pB, pC, point, side, near, far) {
  let intersect;
  if (side === BackSide) {
    intersect = ray.intersectTriangle(pC, pB, pA, true, point);
  } else {
    intersect = ray.intersectTriangle(pA, pB, pC, side !== DoubleSide, point);
  }
  if (intersect === null) return null;
  const distance = ray.origin.distanceTo(point);
  if (distance < near || distance > far) return null;
  return {
    distance,
    point: point.clone()
  };
}
function checkBufferGeometryIntersection(ray, position, normal, uv, uv1, a, b, c, side, near, far) {
  _vA.fromBufferAttribute(position, a);
  _vB.fromBufferAttribute(position, b);
  _vC.fromBufferAttribute(position, c);
  const intersection = checkIntersection(ray, _vA, _vB, _vC, _intersectionPoint, side, near, far);
  if (intersection) {
    if (uv) {
      _uvA.fromBufferAttribute(uv, a);
      _uvB.fromBufferAttribute(uv, b);
      _uvC.fromBufferAttribute(uv, c);
      intersection.uv = new Vector23();
      const res = Triangle2.getInterpolation(_intersectionPoint, _vA, _vB, _vC, _uvA, _uvB, _uvC, intersection.uv);
      if (!IS_GT_REVISION_169) {
        intersection.uv = res;
      }
    }
    if (uv1) {
      _uvA.fromBufferAttribute(uv1, a);
      _uvB.fromBufferAttribute(uv1, b);
      _uvC.fromBufferAttribute(uv1, c);
      intersection.uv1 = new Vector23();
      const res = Triangle2.getInterpolation(_intersectionPoint, _vA, _vB, _vC, _uvA, _uvB, _uvC, intersection.uv1);
      if (!IS_GT_REVISION_169) {
        intersection.uv1 = res;
      }
      if (IS_LT_REVISION_161) {
        intersection.uv2 = intersection.uv1;
      }
    }
    if (normal) {
      _normalA.fromBufferAttribute(normal, a);
      _normalB.fromBufferAttribute(normal, b);
      _normalC.fromBufferAttribute(normal, c);
      intersection.normal = new Vector36();
      const res = Triangle2.getInterpolation(_intersectionPoint, _vA, _vB, _vC, _normalA, _normalB, _normalC, intersection.normal);
      if (intersection.normal.dot(ray.direction) > 0) {
        intersection.normal.multiplyScalar(-1);
      }
      if (!IS_GT_REVISION_169) {
        intersection.normal = res;
      }
    }
    const face = {
      a,
      b,
      c,
      normal: new Vector36(),
      materialIndex: 0
    };
    Triangle2.getNormal(_vA, _vB, _vC, face.normal);
    intersection.face = face;
    intersection.faceIndex = a;
    if (IS_GT_REVISION_169) {
      const barycoord = new Vector36();
      Triangle2.getBarycoord(_intersectionPoint, _vA, _vB, _vC, barycoord);
      intersection.barycoord = barycoord;
    }
  }
  return intersection;
}
function getSide(materialOrSide) {
  return materialOrSide && materialOrSide.isMaterial ? materialOrSide.side : materialOrSide;
}
function intersectTri(geometry, materialOrSide, ray, tri, intersections, near, far) {
  const triOffset = tri * 3;
  let a = triOffset + 0;
  let b = triOffset + 1;
  let c = triOffset + 2;
  const { index, groups } = geometry;
  if (geometry.index) {
    a = index.getX(a);
    b = index.getX(b);
    c = index.getX(c);
  }
  const { position, normal, uv, uv1 } = geometry.attributes;
  if (Array.isArray(materialOrSide)) {
    const firstIndex = tri * 3;
    for (let i = 0, l = groups.length; i < l; i++) {
      const { start, count, materialIndex } = groups[i];
      if (firstIndex >= start && firstIndex < start + count) {
        const side = getSide(materialOrSide[materialIndex]);
        const intersection = checkBufferGeometryIntersection(ray, position, normal, uv, uv1, a, b, c, side, near, far);
        if (intersection) {
          intersection.faceIndex = tri;
          intersection.face.materialIndex = materialIndex;
          if (intersections) {
            intersections.push(intersection);
          } else {
            return intersection;
          }
        }
      }
    }
  } else {
    const side = getSide(materialOrSide);
    const intersection = checkBufferGeometryIntersection(ray, position, normal, uv, uv1, a, b, c, side, near, far);
    if (intersection) {
      intersection.faceIndex = tri;
      intersection.face.materialIndex = 0;
      if (intersections) {
        intersections.push(intersection);
      } else {
        return intersection;
      }
    }
  }
  return null;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/TriangleUtilities.js
import { Vector2 as Vector24, Vector3 as Vector37, Triangle as Triangle3 } from "three";
function setTriangle(tri, i, index, pos) {
  const ta = tri.a;
  const tb = tri.b;
  const tc = tri.c;
  let i0 = i;
  let i1 = i + 1;
  let i2 = i + 2;
  if (index) {
    i0 = index.getX(i0);
    i1 = index.getX(i1);
    i2 = index.getX(i2);
  }
  ta.x = pos.getX(i0);
  ta.y = pos.getY(i0);
  ta.z = pos.getZ(i0);
  tb.x = pos.getX(i1);
  tb.y = pos.getY(i1);
  tb.z = pos.getZ(i1);
  tc.x = pos.getX(i2);
  tc.y = pos.getY(i2);
  tc.z = pos.getZ(i2);
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/iterationUtils.generated.js
function intersectTris(bvh, materialOrSide, ray, offset, count, intersections, near, far) {
  const { geometry, _indirectBuffer } = bvh;
  for (let i = offset, end = offset + count; i < end; i++) {
    intersectTri(geometry, materialOrSide, ray, i, intersections, near, far);
  }
}
function intersectClosestTri(bvh, materialOrSide, ray, offset, count, near, far) {
  const { geometry, _indirectBuffer } = bvh;
  let dist = Infinity;
  let res = null;
  for (let i = offset, end = offset + count; i < end; i++) {
    let intersection;
    intersection = intersectTri(geometry, materialOrSide, ray, i, null, near, far);
    if (intersection && intersection.distance < dist) {
      res = intersection;
      dist = intersection.distance;
    }
  }
  return res;
}
function iterateOverTriangles(offset, count, bvh, intersectsTriangleFunc, contained, depth, triangle4) {
  const { geometry } = bvh;
  const { index } = geometry;
  const pos = geometry.attributes.position;
  for (let i = offset, l = count + offset; i < l; i++) {
    let tri;
    tri = i;
    setTriangle(triangle4, tri * 3, index, pos);
    triangle4.needsUpdate = true;
    if (intersectsTriangleFunc(triangle4, tri, contained, depth)) {
      return true;
    }
  }
  return false;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/refit.generated.js
function refit(bvh, nodeIndices = null) {
  if (nodeIndices && Array.isArray(nodeIndices)) {
    nodeIndices = new Set(nodeIndices);
  }
  const geometry = bvh.geometry;
  const indexArr = geometry.index ? geometry.index.array : null;
  const posAttr = geometry.attributes.position;
  let buffer, uint32Array, uint16Array, float32Array;
  let byteOffset = 0;
  const roots = bvh._roots;
  for (let i = 0, l = roots.length; i < l; i++) {
    buffer = roots[i];
    uint32Array = new Uint32Array(buffer);
    uint16Array = new Uint16Array(buffer);
    float32Array = new Float32Array(buffer);
    _traverse2(0, byteOffset);
    byteOffset += buffer.byteLength;
  }
  function _traverse2(nodeIndex32, byteOffset2, force = false) {
    const nodeIndex16 = nodeIndex32 * 2;
    if (IS_LEAF(nodeIndex16, uint16Array)) {
      const offset = OFFSET(nodeIndex32, uint32Array);
      const count = COUNT(nodeIndex16, uint16Array);
      let minx = Infinity;
      let miny = Infinity;
      let minz = Infinity;
      let maxx = -Infinity;
      let maxy = -Infinity;
      let maxz = -Infinity;
      for (let i = 3 * offset, l = 3 * (offset + count); i < l; i++) {
        let index = indexArr[i];
        const x = posAttr.getX(index);
        const y = posAttr.getY(index);
        const z = posAttr.getZ(index);
        if (x < minx) minx = x;
        if (x > maxx) maxx = x;
        if (y < miny) miny = y;
        if (y > maxy) maxy = y;
        if (z < minz) minz = z;
        if (z > maxz) maxz = z;
      }
      if (float32Array[nodeIndex32 + 0] !== minx || float32Array[nodeIndex32 + 1] !== miny || float32Array[nodeIndex32 + 2] !== minz || float32Array[nodeIndex32 + 3] !== maxx || float32Array[nodeIndex32 + 4] !== maxy || float32Array[nodeIndex32 + 5] !== maxz) {
        float32Array[nodeIndex32 + 0] = minx;
        float32Array[nodeIndex32 + 1] = miny;
        float32Array[nodeIndex32 + 2] = minz;
        float32Array[nodeIndex32 + 3] = maxx;
        float32Array[nodeIndex32 + 4] = maxy;
        float32Array[nodeIndex32 + 5] = maxz;
        return true;
      } else {
        return false;
      }
    } else {
      const left = LEFT_NODE(nodeIndex32);
      const right = RIGHT_NODE(nodeIndex32, uint32Array);
      let forceChildren = force;
      let includesLeft = false;
      let includesRight = false;
      if (nodeIndices) {
        if (!forceChildren) {
          const leftNodeId = left / UINT32_PER_NODE + byteOffset2 / BYTES_PER_NODE;
          const rightNodeId = right / UINT32_PER_NODE + byteOffset2 / BYTES_PER_NODE;
          includesLeft = nodeIndices.has(leftNodeId);
          includesRight = nodeIndices.has(rightNodeId);
          forceChildren = !includesLeft && !includesRight;
        }
      } else {
        includesLeft = true;
        includesRight = true;
      }
      const traverseLeft = forceChildren || includesLeft;
      const traverseRight = forceChildren || includesRight;
      let leftChange = false;
      if (traverseLeft) {
        leftChange = _traverse2(left, byteOffset2, forceChildren);
      }
      let rightChange = false;
      if (traverseRight) {
        rightChange = _traverse2(right, byteOffset2, forceChildren);
      }
      const didChange = leftChange || rightChange;
      if (didChange) {
        for (let i = 0; i < 3; i++) {
          const left_i = left + i;
          const right_i = right + i;
          const minLeftValue = float32Array[left_i];
          const maxLeftValue = float32Array[left_i + 3];
          const minRightValue = float32Array[right_i];
          const maxRightValue = float32Array[right_i + 3];
          float32Array[nodeIndex32 + i] = minLeftValue < minRightValue ? minLeftValue : minRightValue;
          float32Array[nodeIndex32 + i + 3] = maxLeftValue > maxRightValue ? maxLeftValue : maxRightValue;
        }
      }
      return didChange;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/intersectUtils.js
function intersectsNodeBounds(nodeIndex32, array, ray, near, far) {
  let tmin, tmax, tymin, tymax, tzmin, tzmax;
  const invdirx = 1 / ray.direction.x, invdiry = 1 / ray.direction.y, invdirz = 1 / ray.direction.z;
  const ox = ray.origin.x;
  const oy = ray.origin.y;
  const oz = ray.origin.z;
  let minx = array[nodeIndex32];
  let maxx = array[nodeIndex32 + 3];
  let miny = array[nodeIndex32 + 1];
  let maxy = array[nodeIndex32 + 3 + 1];
  let minz = array[nodeIndex32 + 2];
  let maxz = array[nodeIndex32 + 3 + 2];
  if (invdirx >= 0) {
    tmin = (minx - ox) * invdirx;
    tmax = (maxx - ox) * invdirx;
  } else {
    tmin = (maxx - ox) * invdirx;
    tmax = (minx - ox) * invdirx;
  }
  if (invdiry >= 0) {
    tymin = (miny - oy) * invdiry;
    tymax = (maxy - oy) * invdiry;
  } else {
    tymin = (maxy - oy) * invdiry;
    tymax = (miny - oy) * invdiry;
  }
  if (tmin > tymax || tymin > tmax) return false;
  if (tymin > tmin || isNaN(tmin)) tmin = tymin;
  if (tymax < tmax || isNaN(tmax)) tmax = tymax;
  if (invdirz >= 0) {
    tzmin = (minz - oz) * invdirz;
    tzmax = (maxz - oz) * invdirz;
  } else {
    tzmin = (maxz - oz) * invdirz;
    tzmax = (minz - oz) * invdirz;
  }
  if (tmin > tzmax || tzmin > tmax) return false;
  if (tzmin > tmin || tmin !== tmin) tmin = tzmin;
  if (tzmax < tmax || tmax !== tmax) tmax = tzmax;
  return tmin <= far && tmax >= near;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/iterationUtils_indirect.generated.js
function intersectTris_indirect(bvh, materialOrSide, ray, offset, count, intersections, near, far) {
  const { geometry, _indirectBuffer } = bvh;
  for (let i = offset, end = offset + count; i < end; i++) {
    let vi = _indirectBuffer ? _indirectBuffer[i] : i;
    intersectTri(geometry, materialOrSide, ray, vi, intersections, near, far);
  }
}
function intersectClosestTri_indirect(bvh, materialOrSide, ray, offset, count, near, far) {
  const { geometry, _indirectBuffer } = bvh;
  let dist = Infinity;
  let res = null;
  for (let i = offset, end = offset + count; i < end; i++) {
    let intersection;
    intersection = intersectTri(geometry, materialOrSide, ray, _indirectBuffer ? _indirectBuffer[i] : i, null, near, far);
    if (intersection && intersection.distance < dist) {
      res = intersection;
      dist = intersection.distance;
    }
  }
  return res;
}
function iterateOverTriangles_indirect(offset, count, bvh, intersectsTriangleFunc, contained, depth, triangle4) {
  const { geometry } = bvh;
  const { index } = geometry;
  const pos = geometry.attributes.position;
  for (let i = offset, l = count + offset; i < l; i++) {
    let tri;
    tri = bvh.resolveTriangleIndex(i);
    setTriangle(triangle4, tri * 3, index, pos);
    triangle4.needsUpdate = true;
    if (intersectsTriangleFunc(triangle4, tri, contained, depth)) {
      return true;
    }
  }
  return false;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/raycast.generated.js
function raycast(bvh, root, materialOrSide, ray, intersects, near, far) {
  BufferStack.setBuffer(bvh._roots[root]);
  if (intersectsNodeBounds(0, BufferStack.float32Array, ray, near, far)) {
    _raycast(0, bvh, materialOrSide, ray, intersects, near, far);
  }
  BufferStack.clearBuffer();
}
function _raycast(nodeIndex32, bvh, materialOrSide, ray, intersects, near, far) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  const nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    intersectTris(bvh, materialOrSide, ray, offset, count, intersects, near, far);
  } else {
    const leftIndex = LEFT_NODE(nodeIndex32);
    if (intersectsNodeBounds(leftIndex, float32Array, ray, near, far)) {
      _raycast(leftIndex, bvh, materialOrSide, ray, intersects, near, far);
    }
    const rightIndex = RIGHT_NODE(nodeIndex32, uint32Array);
    if (intersectsNodeBounds(rightIndex, float32Array, ray, near, far)) {
      _raycast(rightIndex, bvh, materialOrSide, ray, intersects, near, far);
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/raycastFirst.generated.js
var _xyzFields = ["x", "y", "z"];
function raycastFirst(bvh, root, materialOrSide, ray, near, far) {
  BufferStack.setBuffer(bvh._roots[root]);
  let result = null;
  if (intersectsNodeBounds(0, BufferStack.float32Array, ray, near, far)) {
    result = _raycastFirst(0, bvh, materialOrSide, ray, near, far);
  }
  BufferStack.clearBuffer();
  return result;
}
function _raycastFirst(nodeIndex32, bvh, materialOrSide, ray, near, far) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    return intersectClosestTri(bvh, materialOrSide, ray, offset, count, near, far);
  } else {
    const splitAxis = SPLIT_AXIS(nodeIndex32, uint32Array);
    const xyzAxis = _xyzFields[splitAxis];
    const rayDir = ray.direction[xyzAxis];
    const leftToRight = rayDir >= 0;
    let c1, c2;
    if (leftToRight) {
      c1 = LEFT_NODE(nodeIndex32);
      c2 = RIGHT_NODE(nodeIndex32, uint32Array);
    } else {
      c1 = RIGHT_NODE(nodeIndex32, uint32Array);
      c2 = LEFT_NODE(nodeIndex32);
    }
    const c1Intersection = intersectsNodeBounds(c1, float32Array, ray, near, far);
    const c1Result = c1Intersection ? _raycastFirst(c1, bvh, materialOrSide, ray, near, far) : null;
    if (c1Result) {
      const point = c1Result.point[xyzAxis];
      const isOutside = leftToRight ? point <= float32Array[c2 + splitAxis] : (
        // min bounding data
        point >= float32Array[c2 + splitAxis + 3]
      );
      if (isOutside) {
        return c1Result;
      }
    }
    const c2Intersection = intersectsNodeBounds(c2, float32Array, ray, near, far);
    const c2Result = c2Intersection ? _raycastFirst(c2, bvh, materialOrSide, ray, near, far) : null;
    if (c1Result && c2Result) {
      return c1Result.distance <= c2Result.distance ? c1Result : c2Result;
    } else {
      return c1Result || c2Result || null;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/intersectsGeometry.generated.js
import { Box3 as Box35, Matrix4 as Matrix43 } from "three";
var boundingBox = /* @__PURE__ */ new Box35();
var triangle = /* @__PURE__ */ new ExtendedTriangle();
var triangle2 = /* @__PURE__ */ new ExtendedTriangle();
var invertedMat = /* @__PURE__ */ new Matrix43();
var obb = /* @__PURE__ */ new OrientedBox();
var obb2 = /* @__PURE__ */ new OrientedBox();
function intersectsGeometry(bvh, root, otherGeometry, geometryToBvh) {
  BufferStack.setBuffer(bvh._roots[root]);
  const result = _intersectsGeometry(0, bvh, otherGeometry, geometryToBvh);
  BufferStack.clearBuffer();
  return result;
}
function _intersectsGeometry(nodeIndex32, bvh, otherGeometry, geometryToBvh, cachedObb = null) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  if (cachedObb === null) {
    if (!otherGeometry.boundingBox) {
      otherGeometry.computeBoundingBox();
    }
    obb.set(otherGeometry.boundingBox.min, otherGeometry.boundingBox.max, geometryToBvh);
    cachedObb = obb;
  }
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const thisGeometry = bvh.geometry;
    const thisIndex = thisGeometry.index;
    const thisPos = thisGeometry.attributes.position;
    const otherIndex = otherGeometry.index;
    const otherPos = otherGeometry.attributes.position;
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    invertedMat.copy(geometryToBvh).invert();
    if (otherGeometry.boundsTree) {
      arrayToBox(BOUNDING_DATA_INDEX(nodeIndex32), float32Array, obb2);
      obb2.matrix.copy(invertedMat);
      obb2.needsUpdate = true;
      const res = otherGeometry.boundsTree.shapecast({
        intersectsBounds: (box) => obb2.intersectsBox(box),
        intersectsTriangle: (tri) => {
          tri.a.applyMatrix4(geometryToBvh);
          tri.b.applyMatrix4(geometryToBvh);
          tri.c.applyMatrix4(geometryToBvh);
          tri.needsUpdate = true;
          for (let i = offset * 3, l = (count + offset) * 3; i < l; i += 3) {
            setTriangle(triangle2, i, thisIndex, thisPos);
            triangle2.needsUpdate = true;
            if (tri.intersectsTriangle(triangle2)) {
              return true;
            }
          }
          return false;
        }
      });
      return res;
    } else {
      const otherTriangleCount = getTriCount(otherGeometry);
      for (let i = offset * 3, l = (count + offset) * 3; i < l; i += 3) {
        setTriangle(triangle, i, thisIndex, thisPos);
        triangle.a.applyMatrix4(invertedMat);
        triangle.b.applyMatrix4(invertedMat);
        triangle.c.applyMatrix4(invertedMat);
        triangle.needsUpdate = true;
        for (let i2 = 0, l2 = otherTriangleCount * 3; i2 < l2; i2 += 3) {
          setTriangle(triangle2, i2, otherIndex, otherPos);
          triangle2.needsUpdate = true;
          if (triangle.intersectsTriangle(triangle2)) {
            return true;
          }
        }
      }
    }
  } else {
    const left = LEFT_NODE(nodeIndex32);
    const right = RIGHT_NODE(nodeIndex32, uint32Array);
    arrayToBox(BOUNDING_DATA_INDEX(left), float32Array, boundingBox);
    const leftIntersection = cachedObb.intersectsBox(boundingBox) && _intersectsGeometry(left, bvh, otherGeometry, geometryToBvh, cachedObb);
    if (leftIntersection) return true;
    arrayToBox(BOUNDING_DATA_INDEX(right), float32Array, boundingBox);
    const rightIntersection = cachedObb.intersectsBox(boundingBox) && _intersectsGeometry(right, bvh, otherGeometry, geometryToBvh, cachedObb);
    if (rightIntersection) return true;
    return false;
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/closestPointToGeometry.generated.js
import { Matrix4 as Matrix44, Vector3 as Vector38 } from "three";
var tempMatrix = /* @__PURE__ */ new Matrix44();
var obb3 = /* @__PURE__ */ new OrientedBox();
var obb22 = /* @__PURE__ */ new OrientedBox();
var temp12 = /* @__PURE__ */ new Vector38();
var temp2 = /* @__PURE__ */ new Vector38();
var temp3 = /* @__PURE__ */ new Vector38();
var temp4 = /* @__PURE__ */ new Vector38();
function closestPointToGeometry(bvh, otherGeometry, geometryToBvh, target1 = {}, target2 = {}, minThreshold = 0, maxThreshold = Infinity) {
  if (!otherGeometry.boundingBox) {
    otherGeometry.computeBoundingBox();
  }
  obb3.set(otherGeometry.boundingBox.min, otherGeometry.boundingBox.max, geometryToBvh);
  obb3.needsUpdate = true;
  const geometry = bvh.geometry;
  const pos = geometry.attributes.position;
  const index = geometry.index;
  const otherPos = otherGeometry.attributes.position;
  const otherIndex = otherGeometry.index;
  const triangle4 = ExtendedTrianglePool.getPrimitive();
  const triangle23 = ExtendedTrianglePool.getPrimitive();
  let tempTarget1 = temp12;
  let tempTargetDest1 = temp2;
  let tempTarget2 = null;
  let tempTargetDest2 = null;
  if (target2) {
    tempTarget2 = temp3;
    tempTargetDest2 = temp4;
  }
  let closestDistance = Infinity;
  let closestDistanceTriIndex = null;
  let closestDistanceOtherTriIndex = null;
  tempMatrix.copy(geometryToBvh).invert();
  obb22.matrix.copy(tempMatrix);
  bvh.shapecast(
    {
      boundsTraverseOrder: (box) => {
        return obb3.distanceToBox(box);
      },
      intersectsBounds: (box, isLeaf, score) => {
        if (score < closestDistance && score < maxThreshold) {
          if (isLeaf) {
            obb22.min.copy(box.min);
            obb22.max.copy(box.max);
            obb22.needsUpdate = true;
          }
          return true;
        }
        return false;
      },
      intersectsRange: (offset, count) => {
        if (otherGeometry.boundsTree) {
          const otherBvh = otherGeometry.boundsTree;
          return otherBvh.shapecast({
            boundsTraverseOrder: (box) => {
              return obb22.distanceToBox(box);
            },
            intersectsBounds: (box, isLeaf, score) => {
              return score < closestDistance && score < maxThreshold;
            },
            intersectsRange: (otherOffset, otherCount) => {
              for (let i2 = otherOffset, l2 = otherOffset + otherCount; i2 < l2; i2++) {
                setTriangle(triangle23, 3 * i2, otherIndex, otherPos);
                triangle23.a.applyMatrix4(geometryToBvh);
                triangle23.b.applyMatrix4(geometryToBvh);
                triangle23.c.applyMatrix4(geometryToBvh);
                triangle23.needsUpdate = true;
                for (let i = offset, l = offset + count; i < l; i++) {
                  setTriangle(triangle4, 3 * i, index, pos);
                  triangle4.needsUpdate = true;
                  const dist = triangle4.distanceToTriangle(triangle23, tempTarget1, tempTarget2);
                  if (dist < closestDistance) {
                    tempTargetDest1.copy(tempTarget1);
                    if (tempTargetDest2) {
                      tempTargetDest2.copy(tempTarget2);
                    }
                    closestDistance = dist;
                    closestDistanceTriIndex = i;
                    closestDistanceOtherTriIndex = i2;
                  }
                  if (dist < minThreshold) {
                    return true;
                  }
                }
              }
            }
          });
        } else {
          const triCount = getTriCount(otherGeometry);
          for (let i2 = 0, l2 = triCount; i2 < l2; i2++) {
            setTriangle(triangle23, 3 * i2, otherIndex, otherPos);
            triangle23.a.applyMatrix4(geometryToBvh);
            triangle23.b.applyMatrix4(geometryToBvh);
            triangle23.c.applyMatrix4(geometryToBvh);
            triangle23.needsUpdate = true;
            for (let i = offset, l = offset + count; i < l; i++) {
              setTriangle(triangle4, 3 * i, index, pos);
              triangle4.needsUpdate = true;
              const dist = triangle4.distanceToTriangle(triangle23, tempTarget1, tempTarget2);
              if (dist < closestDistance) {
                tempTargetDest1.copy(tempTarget1);
                if (tempTargetDest2) {
                  tempTargetDest2.copy(tempTarget2);
                }
                closestDistance = dist;
                closestDistanceTriIndex = i;
                closestDistanceOtherTriIndex = i2;
              }
              if (dist < minThreshold) {
                return true;
              }
            }
          }
        }
      }
    }
  );
  ExtendedTrianglePool.releasePrimitive(triangle4);
  ExtendedTrianglePool.releasePrimitive(triangle23);
  if (closestDistance === Infinity) {
    return null;
  }
  if (!target1.point) {
    target1.point = tempTargetDest1.clone();
  } else {
    target1.point.copy(tempTargetDest1);
  }
  target1.distance = closestDistance, target1.faceIndex = closestDistanceTriIndex;
  if (target2) {
    if (!target2.point) target2.point = tempTargetDest2.clone();
    else target2.point.copy(tempTargetDest2);
    target2.point.applyMatrix4(tempMatrix);
    tempTargetDest1.applyMatrix4(tempMatrix);
    target2.distance = tempTargetDest1.sub(target2.point).length();
    target2.faceIndex = closestDistanceOtherTriIndex;
  }
  return target1;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/refit_indirect.generated.js
function refit_indirect(bvh, nodeIndices = null) {
  if (nodeIndices && Array.isArray(nodeIndices)) {
    nodeIndices = new Set(nodeIndices);
  }
  const geometry = bvh.geometry;
  const indexArr = geometry.index ? geometry.index.array : null;
  const posAttr = geometry.attributes.position;
  let buffer, uint32Array, uint16Array, float32Array;
  let byteOffset = 0;
  const roots = bvh._roots;
  for (let i = 0, l = roots.length; i < l; i++) {
    buffer = roots[i];
    uint32Array = new Uint32Array(buffer);
    uint16Array = new Uint16Array(buffer);
    float32Array = new Float32Array(buffer);
    _traverse2(0, byteOffset);
    byteOffset += buffer.byteLength;
  }
  function _traverse2(nodeIndex32, byteOffset2, force = false) {
    const nodeIndex16 = nodeIndex32 * 2;
    if (IS_LEAF(nodeIndex16, uint16Array)) {
      const offset = OFFSET(nodeIndex32, uint32Array);
      const count = COUNT(nodeIndex16, uint16Array);
      let minx = Infinity;
      let miny = Infinity;
      let minz = Infinity;
      let maxx = -Infinity;
      let maxy = -Infinity;
      let maxz = -Infinity;
      for (let i = offset, l = offset + count; i < l; i++) {
        const t = 3 * bvh.resolveTriangleIndex(i);
        for (let j = 0; j < 3; j++) {
          let index = t + j;
          index = indexArr ? indexArr[index] : index;
          const x = posAttr.getX(index);
          const y = posAttr.getY(index);
          const z = posAttr.getZ(index);
          if (x < minx) minx = x;
          if (x > maxx) maxx = x;
          if (y < miny) miny = y;
          if (y > maxy) maxy = y;
          if (z < minz) minz = z;
          if (z > maxz) maxz = z;
        }
      }
      if (float32Array[nodeIndex32 + 0] !== minx || float32Array[nodeIndex32 + 1] !== miny || float32Array[nodeIndex32 + 2] !== minz || float32Array[nodeIndex32 + 3] !== maxx || float32Array[nodeIndex32 + 4] !== maxy || float32Array[nodeIndex32 + 5] !== maxz) {
        float32Array[nodeIndex32 + 0] = minx;
        float32Array[nodeIndex32 + 1] = miny;
        float32Array[nodeIndex32 + 2] = minz;
        float32Array[nodeIndex32 + 3] = maxx;
        float32Array[nodeIndex32 + 4] = maxy;
        float32Array[nodeIndex32 + 5] = maxz;
        return true;
      } else {
        return false;
      }
    } else {
      const left = LEFT_NODE(nodeIndex32);
      const right = RIGHT_NODE(nodeIndex32, uint32Array);
      let forceChildren = force;
      let includesLeft = false;
      let includesRight = false;
      if (nodeIndices) {
        if (!forceChildren) {
          const leftNodeId = left / UINT32_PER_NODE + byteOffset2 / BYTES_PER_NODE;
          const rightNodeId = right / UINT32_PER_NODE + byteOffset2 / BYTES_PER_NODE;
          includesLeft = nodeIndices.has(leftNodeId);
          includesRight = nodeIndices.has(rightNodeId);
          forceChildren = !includesLeft && !includesRight;
        }
      } else {
        includesLeft = true;
        includesRight = true;
      }
      const traverseLeft = forceChildren || includesLeft;
      const traverseRight = forceChildren || includesRight;
      let leftChange = false;
      if (traverseLeft) {
        leftChange = _traverse2(left, byteOffset2, forceChildren);
      }
      let rightChange = false;
      if (traverseRight) {
        rightChange = _traverse2(right, byteOffset2, forceChildren);
      }
      const didChange = leftChange || rightChange;
      if (didChange) {
        for (let i = 0; i < 3; i++) {
          const left_i = left + i;
          const right_i = right + i;
          const minLeftValue = float32Array[left_i];
          const maxLeftValue = float32Array[left_i + 3];
          const minRightValue = float32Array[right_i];
          const maxRightValue = float32Array[right_i + 3];
          float32Array[nodeIndex32 + i] = minLeftValue < minRightValue ? minLeftValue : minRightValue;
          float32Array[nodeIndex32 + i + 3] = maxLeftValue > maxRightValue ? maxLeftValue : maxRightValue;
        }
      }
      return didChange;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/raycast_indirect.generated.js
function raycast_indirect(bvh, root, materialOrSide, ray, intersects, near, far) {
  BufferStack.setBuffer(bvh._roots[root]);
  if (intersectsNodeBounds(0, BufferStack.float32Array, ray, near, far)) {
    _raycast2(0, bvh, materialOrSide, ray, intersects, near, far);
  }
  BufferStack.clearBuffer();
}
function _raycast2(nodeIndex32, bvh, materialOrSide, ray, intersects, near, far) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  const nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    intersectTris_indirect(bvh, materialOrSide, ray, offset, count, intersects, near, far);
  } else {
    const leftIndex = LEFT_NODE(nodeIndex32);
    if (intersectsNodeBounds(leftIndex, float32Array, ray, near, far)) {
      _raycast2(leftIndex, bvh, materialOrSide, ray, intersects, near, far);
    }
    const rightIndex = RIGHT_NODE(nodeIndex32, uint32Array);
    if (intersectsNodeBounds(rightIndex, float32Array, ray, near, far)) {
      _raycast2(rightIndex, bvh, materialOrSide, ray, intersects, near, far);
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/raycastFirst_indirect.generated.js
var _xyzFields2 = ["x", "y", "z"];
function raycastFirst_indirect(bvh, root, materialOrSide, ray, near, far) {
  BufferStack.setBuffer(bvh._roots[root]);
  let result = null;
  if (intersectsNodeBounds(0, BufferStack.float32Array, ray, near, far)) {
    result = _raycastFirst2(0, bvh, materialOrSide, ray, near, far);
  }
  BufferStack.clearBuffer();
  return result;
}
function _raycastFirst2(nodeIndex32, bvh, materialOrSide, ray, near, far) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    return intersectClosestTri_indirect(bvh, materialOrSide, ray, offset, count, near, far);
  } else {
    const splitAxis = SPLIT_AXIS(nodeIndex32, uint32Array);
    const xyzAxis = _xyzFields2[splitAxis];
    const rayDir = ray.direction[xyzAxis];
    const leftToRight = rayDir >= 0;
    let c1, c2;
    if (leftToRight) {
      c1 = LEFT_NODE(nodeIndex32);
      c2 = RIGHT_NODE(nodeIndex32, uint32Array);
    } else {
      c1 = RIGHT_NODE(nodeIndex32, uint32Array);
      c2 = LEFT_NODE(nodeIndex32);
    }
    const c1Intersection = intersectsNodeBounds(c1, float32Array, ray, near, far);
    const c1Result = c1Intersection ? _raycastFirst2(c1, bvh, materialOrSide, ray, near, far) : null;
    if (c1Result) {
      const point = c1Result.point[xyzAxis];
      const isOutside = leftToRight ? point <= float32Array[c2 + splitAxis] : (
        // min bounding data
        point >= float32Array[c2 + splitAxis + 3]
      );
      if (isOutside) {
        return c1Result;
      }
    }
    const c2Intersection = intersectsNodeBounds(c2, float32Array, ray, near, far);
    const c2Result = c2Intersection ? _raycastFirst2(c2, bvh, materialOrSide, ray, near, far) : null;
    if (c1Result && c2Result) {
      return c1Result.distance <= c2Result.distance ? c1Result : c2Result;
    } else {
      return c1Result || c2Result || null;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/intersectsGeometry_indirect.generated.js
import { Box3 as Box36, Matrix4 as Matrix45 } from "three";
var boundingBox2 = /* @__PURE__ */ new Box36();
var triangle3 = /* @__PURE__ */ new ExtendedTriangle();
var triangle22 = /* @__PURE__ */ new ExtendedTriangle();
var invertedMat2 = /* @__PURE__ */ new Matrix45();
var obb4 = /* @__PURE__ */ new OrientedBox();
var obb23 = /* @__PURE__ */ new OrientedBox();
function intersectsGeometry_indirect(bvh, root, otherGeometry, geometryToBvh) {
  BufferStack.setBuffer(bvh._roots[root]);
  const result = _intersectsGeometry2(0, bvh, otherGeometry, geometryToBvh);
  BufferStack.clearBuffer();
  return result;
}
function _intersectsGeometry2(nodeIndex32, bvh, otherGeometry, geometryToBvh, cachedObb = null) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  if (cachedObb === null) {
    if (!otherGeometry.boundingBox) {
      otherGeometry.computeBoundingBox();
    }
    obb4.set(otherGeometry.boundingBox.min, otherGeometry.boundingBox.max, geometryToBvh);
    cachedObb = obb4;
  }
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const thisGeometry = bvh.geometry;
    const thisIndex = thisGeometry.index;
    const thisPos = thisGeometry.attributes.position;
    const otherIndex = otherGeometry.index;
    const otherPos = otherGeometry.attributes.position;
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    invertedMat2.copy(geometryToBvh).invert();
    if (otherGeometry.boundsTree) {
      arrayToBox(BOUNDING_DATA_INDEX(nodeIndex32), float32Array, obb23);
      obb23.matrix.copy(invertedMat2);
      obb23.needsUpdate = true;
      const res = otherGeometry.boundsTree.shapecast({
        intersectsBounds: (box) => obb23.intersectsBox(box),
        intersectsTriangle: (tri) => {
          tri.a.applyMatrix4(geometryToBvh);
          tri.b.applyMatrix4(geometryToBvh);
          tri.c.applyMatrix4(geometryToBvh);
          tri.needsUpdate = true;
          for (let i = offset, l = count + offset; i < l; i++) {
            setTriangle(triangle22, 3 * bvh.resolveTriangleIndex(i), thisIndex, thisPos);
            triangle22.needsUpdate = true;
            if (tri.intersectsTriangle(triangle22)) {
              return true;
            }
          }
          return false;
        }
      });
      return res;
    } else {
      const otherTriangleCount = getTriCount(otherGeometry);
      for (let i = offset, l = count + offset; i < l; i++) {
        const ti = bvh.resolveTriangleIndex(i);
        setTriangle(triangle3, 3 * ti, thisIndex, thisPos);
        triangle3.a.applyMatrix4(invertedMat2);
        triangle3.b.applyMatrix4(invertedMat2);
        triangle3.c.applyMatrix4(invertedMat2);
        triangle3.needsUpdate = true;
        for (let i2 = 0, l2 = otherTriangleCount * 3; i2 < l2; i2 += 3) {
          setTriangle(triangle22, i2, otherIndex, otherPos);
          triangle22.needsUpdate = true;
          if (triangle3.intersectsTriangle(triangle22)) {
            return true;
          }
        }
      }
    }
  } else {
    const left = LEFT_NODE(nodeIndex32);
    const right = RIGHT_NODE(nodeIndex32, uint32Array);
    arrayToBox(BOUNDING_DATA_INDEX(left), float32Array, boundingBox2);
    const leftIntersection = cachedObb.intersectsBox(boundingBox2) && _intersectsGeometry2(left, bvh, otherGeometry, geometryToBvh, cachedObb);
    if (leftIntersection) return true;
    arrayToBox(BOUNDING_DATA_INDEX(right), float32Array, boundingBox2);
    const rightIntersection = cachedObb.intersectsBox(boundingBox2) && _intersectsGeometry2(right, bvh, otherGeometry, geometryToBvh, cachedObb);
    if (rightIntersection) return true;
    return false;
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/closestPointToGeometry_indirect.generated.js
import { Matrix4 as Matrix46, Vector3 as Vector39 } from "three";
var tempMatrix2 = /* @__PURE__ */ new Matrix46();
var obb5 = /* @__PURE__ */ new OrientedBox();
var obb24 = /* @__PURE__ */ new OrientedBox();
var temp13 = /* @__PURE__ */ new Vector39();
var temp22 = /* @__PURE__ */ new Vector39();
var temp32 = /* @__PURE__ */ new Vector39();
var temp42 = /* @__PURE__ */ new Vector39();
function closestPointToGeometry_indirect(bvh, otherGeometry, geometryToBvh, target1 = {}, target2 = {}, minThreshold = 0, maxThreshold = Infinity) {
  if (!otherGeometry.boundingBox) {
    otherGeometry.computeBoundingBox();
  }
  obb5.set(otherGeometry.boundingBox.min, otherGeometry.boundingBox.max, geometryToBvh);
  obb5.needsUpdate = true;
  const geometry = bvh.geometry;
  const pos = geometry.attributes.position;
  const index = geometry.index;
  const otherPos = otherGeometry.attributes.position;
  const otherIndex = otherGeometry.index;
  const triangle4 = ExtendedTrianglePool.getPrimitive();
  const triangle23 = ExtendedTrianglePool.getPrimitive();
  let tempTarget1 = temp13;
  let tempTargetDest1 = temp22;
  let tempTarget2 = null;
  let tempTargetDest2 = null;
  if (target2) {
    tempTarget2 = temp32;
    tempTargetDest2 = temp42;
  }
  let closestDistance = Infinity;
  let closestDistanceTriIndex = null;
  let closestDistanceOtherTriIndex = null;
  tempMatrix2.copy(geometryToBvh).invert();
  obb24.matrix.copy(tempMatrix2);
  bvh.shapecast(
    {
      boundsTraverseOrder: (box) => {
        return obb5.distanceToBox(box);
      },
      intersectsBounds: (box, isLeaf, score) => {
        if (score < closestDistance && score < maxThreshold) {
          if (isLeaf) {
            obb24.min.copy(box.min);
            obb24.max.copy(box.max);
            obb24.needsUpdate = true;
          }
          return true;
        }
        return false;
      },
      intersectsRange: (offset, count) => {
        if (otherGeometry.boundsTree) {
          const otherBvh = otherGeometry.boundsTree;
          return otherBvh.shapecast({
            boundsTraverseOrder: (box) => {
              return obb24.distanceToBox(box);
            },
            intersectsBounds: (box, isLeaf, score) => {
              return score < closestDistance && score < maxThreshold;
            },
            intersectsRange: (otherOffset, otherCount) => {
              for (let i2 = otherOffset, l2 = otherOffset + otherCount; i2 < l2; i2++) {
                const ti2 = otherBvh.resolveTriangleIndex(i2);
                setTriangle(triangle23, 3 * ti2, otherIndex, otherPos);
                triangle23.a.applyMatrix4(geometryToBvh);
                triangle23.b.applyMatrix4(geometryToBvh);
                triangle23.c.applyMatrix4(geometryToBvh);
                triangle23.needsUpdate = true;
                for (let i = offset, l = offset + count; i < l; i++) {
                  const ti = bvh.resolveTriangleIndex(i);
                  setTriangle(triangle4, 3 * ti, index, pos);
                  triangle4.needsUpdate = true;
                  const dist = triangle4.distanceToTriangle(triangle23, tempTarget1, tempTarget2);
                  if (dist < closestDistance) {
                    tempTargetDest1.copy(tempTarget1);
                    if (tempTargetDest2) {
                      tempTargetDest2.copy(tempTarget2);
                    }
                    closestDistance = dist;
                    closestDistanceTriIndex = i;
                    closestDistanceOtherTriIndex = i2;
                  }
                  if (dist < minThreshold) {
                    return true;
                  }
                }
              }
            }
          });
        } else {
          const triCount = getTriCount(otherGeometry);
          for (let i2 = 0, l2 = triCount; i2 < l2; i2++) {
            setTriangle(triangle23, 3 * i2, otherIndex, otherPos);
            triangle23.a.applyMatrix4(geometryToBvh);
            triangle23.b.applyMatrix4(geometryToBvh);
            triangle23.c.applyMatrix4(geometryToBvh);
            triangle23.needsUpdate = true;
            for (let i = offset, l = offset + count; i < l; i++) {
              const ti = bvh.resolveTriangleIndex(i);
              setTriangle(triangle4, 3 * ti, index, pos);
              triangle4.needsUpdate = true;
              const dist = triangle4.distanceToTriangle(triangle23, tempTarget1, tempTarget2);
              if (dist < closestDistance) {
                tempTargetDest1.copy(tempTarget1);
                if (tempTargetDest2) {
                  tempTargetDest2.copy(tempTarget2);
                }
                closestDistance = dist;
                closestDistanceTriIndex = i;
                closestDistanceOtherTriIndex = i2;
              }
              if (dist < minThreshold) {
                return true;
              }
            }
          }
        }
      }
    }
  );
  ExtendedTrianglePool.releasePrimitive(triangle4);
  ExtendedTrianglePool.releasePrimitive(triangle23);
  if (closestDistance === Infinity) {
    return null;
  }
  if (!target1.point) {
    target1.point = tempTargetDest1.clone();
  } else {
    target1.point.copy(tempTargetDest1);
  }
  target1.distance = closestDistance, target1.faceIndex = closestDistanceTriIndex;
  if (target2) {
    if (!target2.point) target2.point = tempTargetDest2.clone();
    else target2.point.copy(tempTargetDest2);
    target2.point.applyMatrix4(tempMatrix2);
    tempTargetDest1.applyMatrix4(tempMatrix2);
    target2.distance = tempTargetDest1.sub(target2.point).length();
    target2.faceIndex = closestDistanceOtherTriIndex;
  }
  return target1;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/GeometryRayIntersectUtilities.js
function convertRaycastIntersect(hit, object, raycaster) {
  if (hit === null) {
    return null;
  }
  hit.point.applyMatrix4(object.matrixWorld);
  hit.distance = hit.point.distanceTo(raycaster.ray.origin);
  hit.object = object;
  return hit;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/MeshBVH.js
var _obb = /* @__PURE__ */ new OrientedBox();
var _ray = /* @__PURE__ */ new Ray();
var _direction = /* @__PURE__ */ new Vector310();
var _inverseMatrix = /* @__PURE__ */ new Matrix47();
var _worldScale = /* @__PURE__ */ new Vector310();
var _getters = ["getX", "getY", "getZ"];
var MeshBVH = class _MeshBVH extends GeometryBVH {
  /**
   * Generates a representation of the complete bounds tree and the geometry index buffer which
   * can be used to recreate a bounds tree using the `deserialize` function. The `serialize` and
   * `deserialize` functions can be used to generate a MeshBVH asynchronously in a background web
   * worker to prevent the main thread from stuttering. The BVH roots buffer stored in the
   * serialized representation are the same as the ones used by the original BVH so they should
   * not be modified. If `SharedArrayBuffers` are used then the same BVH memory can be used for
   * multiple BVH in multiple WebWorkers.
   *
   * @static
   * @param {MeshBVH} bvh - The BVH to serialize.
   * @param {Object} [options]
   * @param {boolean} [options.cloneBuffers=true] - If `true`, the index and BVH root buffers
   *   are cloned so the serialized data is independent of the live BVH.
   * @returns {SerializedBVH}
   */
  static serialize(bvh, options = {}) {
    options = {
      cloneBuffers: true,
      ...options
    };
    const geometry = bvh.geometry;
    const rootData = bvh._roots;
    const indirectBuffer = bvh._indirectBuffer;
    const indexAttribute = geometry.getIndex();
    const result = {
      version: 1,
      roots: null,
      index: null,
      indirectBuffer: null
    };
    if (options.cloneBuffers) {
      result.roots = rootData.map((root) => root.slice());
      result.index = indexAttribute ? indexAttribute.array.slice() : null;
      result.indirectBuffer = indirectBuffer ? indirectBuffer.slice() : null;
    } else {
      result.roots = rootData;
      result.index = indexAttribute ? indexAttribute.array : null;
      result.indirectBuffer = indirectBuffer;
    }
    return result;
  }
  /**
   * Returns a new MeshBVH instance from the serialized data. `geometry` is the geometry used
   * to generate the original BVH `data` was derived from. The root buffers stored in `data`
   * are set directly on the new BVH so the memory is shared.
   *
   * @static
   * @param {SerializedBVH} data - Serialized BVH data.
   * @param {BufferGeometry} geometry - The geometry the BVH was originally built from.
   * @param {Object} [options]
   * @param {boolean} [options.setIndex=true] - If `true`, sets `geometry.index` from the
   *   serialized index buffer (creating one if none exists).
   * @returns {MeshBVH}
   */
  static deserialize(data, geometry, options = {}) {
    options = {
      setIndex: true,
      indirect: Boolean(data.indirectBuffer),
      ...options
    };
    const { index, roots, indirectBuffer } = data;
    if (!data.version) {
      console.warn(
        "MeshBVH.deserialize: Serialization format has been changed and will be fixed up. It is recommended to regenerate any stored serialized data."
      );
      fixupVersion0(roots);
    }
    const bvh = new _MeshBVH(geometry, { ...options, [SKIP_GENERATION]: true });
    bvh._roots = roots;
    bvh._indirectBuffer = indirectBuffer || null;
    if (options.setIndex) {
      const indexAttribute = geometry.getIndex();
      if (indexAttribute === null) {
        const newIndex = new BufferAttribute2(data.index, 1, false);
        geometry.setIndex(newIndex);
      } else if (indexAttribute.array !== index) {
        indexAttribute.array.set(index);
        indexAttribute.needsUpdate = true;
      }
    }
    return bvh;
    function fixupVersion0(roots2) {
      for (let rootIndex = 0; rootIndex < roots2.length; rootIndex++) {
        const root = roots2[rootIndex];
        const uint32Array = new Uint32Array(root);
        const uint16Array = new Uint16Array(root);
        for (let node = 0, l = root.byteLength / BYTES_PER_NODE; node < l; node++) {
          const node32Index = UINT32_PER_NODE * node;
          const node16Index = 2 * node32Index;
          if (!IS_LEAF(node16Index, uint16Array)) {
            uint32Array[node32Index + 6] = uint32Array[node32Index + 6] / UINT32_PER_NODE - node;
          }
        }
      }
    }
  }
  get primitiveStride() {
    return 3;
  }
  /**
   * Helper function for use when `indirect` is set to true. This function takes a triangle
   * index in the BVH layout and returns the associated triangle index in the geometry index
   * buffer or position attribute.
   * @type {function(number): number}
   * @readonly
   */
  get resolveTriangleIndex() {
    return this.resolvePrimitiveIndex;
  }
  constructor(geometry, options = {}) {
    if (options.maxLeafTris) {
      console.warn('MeshBVH: "maxLeafTris" option has been deprecated. Use "targetLeafSize", instead.');
      options = {
        ...options,
        targetLeafSize: options.maxLeafTris
      };
    }
    super(geometry, options);
  }
  /**
   * Adjusts all triangle offsets stored in the BVH by the given offset. This is useful when the
   * triangle data has been compacted or shifted in the geometry buffers (e.g. in `BatchedMesh`
   * when geometries are compacted using the 'optimize' function or constructing a 'merged' BVH).
   * This function only adjusts the BVH to point to different triangles in the geometry. The
   * geometry's index buffer and/or position attributes must be updated separately to match.
   *
   * @param {number} offset
   * @returns {void}
   */
  // implement abstract methods from BVH base class
  shiftTriangleOffsets(offset) {
    return super.shiftPrimitiveOffsets(offset);
  }
  // write primitive bounds to the buffer - used only for validateBounds at the moment
  writePrimitiveBounds(i, targetBuffer, baseIndex) {
    const geometry = this.geometry;
    const indirectBuffer = this._indirectBuffer;
    const posAttr = geometry.attributes.position;
    const index = geometry.index ? geometry.index.array : null;
    const tri = indirectBuffer ? indirectBuffer[i] : i;
    const tri3 = tri * 3;
    let ai = tri3 + 0;
    let bi = tri3 + 1;
    let ci = tri3 + 2;
    if (index) {
      ai = index[ai];
      bi = index[bi];
      ci = index[ci];
    }
    for (let el = 0; el < 3; el++) {
      const a = posAttr[_getters[el]](ai);
      const b = posAttr[_getters[el]](bi);
      const c = posAttr[_getters[el]](ci);
      let min = a;
      if (b < min) min = b;
      if (c < min) min = c;
      let max = a;
      if (b > max) max = b;
      if (c > max) max = c;
      targetBuffer[baseIndex + el] = min;
      targetBuffer[baseIndex + el + 3] = max;
    }
    return targetBuffer;
  }
  // precomputes the bounding box for each triangle; required for quickly calculating tree splits.
  // result is an array of size count * 6 where triangle i maps to a
  // [x_center, x_delta, y_center, y_delta, z_center, z_delta] tuple starting at index (i - offset) * 6,
  // representing the center and half-extent in each dimension of triangle i
  computePrimitiveBounds(offset, count, targetBuffer) {
    const geometry = this.geometry;
    const indirectBuffer = this._indirectBuffer;
    const posAttr = geometry.attributes.position;
    const index = geometry.index ? geometry.index.array : null;
    const normalized = posAttr.normalized;
    if (offset < 0 || count + offset - targetBuffer.offset > targetBuffer.length / 6) {
      throw new Error("MeshBVH: compute triangle bounds range is invalid.");
    }
    const posArr = posAttr.array;
    const bufferOffset = posAttr.offset || 0;
    let stride = 3;
    if (posAttr.isInterleavedBufferAttribute) {
      stride = posAttr.data.stride;
    }
    const getters = ["getX", "getY", "getZ"];
    const writeOffset = targetBuffer.offset;
    for (let i = offset, l = offset + count; i < l; i++) {
      const tri = indirectBuffer ? indirectBuffer[i] : i;
      const tri3 = tri * 3;
      const boundsIndexOffset = (i - writeOffset) * 6;
      let ai = tri3 + 0;
      let bi = tri3 + 1;
      let ci = tri3 + 2;
      if (index) {
        ai = index[ai];
        bi = index[bi];
        ci = index[ci];
      }
      if (!normalized) {
        ai = ai * stride + bufferOffset;
        bi = bi * stride + bufferOffset;
        ci = ci * stride + bufferOffset;
      }
      for (let el = 0; el < 3; el++) {
        let a, b, c;
        if (normalized) {
          a = posAttr[getters[el]](ai);
          b = posAttr[getters[el]](bi);
          c = posAttr[getters[el]](ci);
        } else {
          a = posArr[ai + el];
          b = posArr[bi + el];
          c = posArr[ci + el];
        }
        let min = a;
        if (b < min) min = b;
        if (c < min) min = c;
        let max = a;
        if (b > max) max = b;
        if (c > max) max = c;
        const halfExtents = (max - min) / 2;
        const el2 = el * 2;
        targetBuffer[boundsIndexOffset + el2 + 0] = min + halfExtents;
        targetBuffer[boundsIndexOffset + el2 + 1] = halfExtents + (Math.abs(min) + halfExtents) * FLOAT32_EPSILON;
      }
    }
    return targetBuffer;
  }
  /**
   * A convenience function for performing a raycast based on a mesh. Results are formed like
   * three.js raycast results in world frame.
   *
   * @param {Object3D} object
   * @param {Raycaster} raycaster
   * @param {Array<Intersection>} [intersects=[]]
   * @returns {Array<Intersection>}
   */
  raycastObject3D(object, raycaster, intersects = []) {
    const { material } = object;
    if (material === void 0) {
      return;
    }
    _inverseMatrix.copy(object.matrixWorld).invert();
    _ray.copy(raycaster.ray).applyMatrix4(_inverseMatrix);
    _worldScale.setFromMatrixScale(object.matrixWorld);
    _direction.copy(_ray.direction).multiply(_worldScale);
    const scaleFactor = _direction.length();
    const near = raycaster.near / scaleFactor;
    const far = raycaster.far / scaleFactor;
    if (raycaster.firstHitOnly === true) {
      let hit = this.raycastFirst(_ray, material, near, far);
      hit = convertRaycastIntersect(hit, object, raycaster);
      if (hit) {
        intersects.push(hit);
      }
    } else {
      const hits = this.raycast(_ray, material, near, far);
      for (let i = 0, l = hits.length; i < l; i++) {
        const hit = convertRaycastIntersect(hits[i], object, raycaster);
        if (hit) {
          intersects.push(hit);
        }
      }
    }
    return intersects;
  }
  /**
   * Refit the node bounds to the current triangle positions. This is quicker than regenerating
   * a new BVH but will not be optimal after significant changes to the vertices. `nodeIndices`
   * is a set of node indices (provided by the `shapecast` function) that need to be refit
   * including all internal nodes.
   *
   * @param {Set<number>|Array<number>|null} [nodeIndices=null]
   */
  refit(nodeIndices = null) {
    const refitFunc = this.indirect ? refit_indirect : refit;
    return refitFunc(this, nodeIndices);
  }
  /* Core Cast Functions */
  /**
   * Returns all raycast triangle hits in unsorted order. It is expected that `ray` is in the
   * frame of the BVH already. Likewise the returned results are also provided in the local
   * frame of the BVH. The `side` identifier is used to determine the side to check when
   * raycasting or a material with the given side field can be passed. If an array of materials
   * is provided then it is expected that the geometry has groups and the appropriate material
   * side is used per group.
   *
   * Note that unlike three.js' Raycaster results the points and distances in the intersections
   * returned from this function are relative to the local frame of the MeshBVH. When using the
   * `acceleratedRaycast` function as an override for `Mesh.raycast` they are transformed into
   * world space to be consistent with three's results.
   *
   * @param {Ray} ray
   * @param {number|Material|Array<Material>} [materialOrSide=FrontSide]
   * @param {number} [near=0]
   * @param {number} [far=Infinity]
   * @returns {Array<Intersection>}
   */
  raycast(ray, materialOrSide = FrontSide, near = 0, far = Infinity) {
    const roots = this._roots;
    const intersects = [];
    const raycastFunc = this.indirect ? raycast_indirect : raycast;
    for (let i = 0, l = roots.length; i < l; i++) {
      raycastFunc(this, i, materialOrSide, ray, intersects, near, far);
    }
    return intersects;
  }
  /**
   * Returns the first raycast hit in the model. This is typically much faster than returning
   * all hits. See `raycast` for information on the side and material options as well as the
   * frame of the returned intersections.
   *
   * @param {Ray} ray
   * @param {number|Material|Array<Material>} [materialOrSide=FrontSide]
   * @param {number} [near=0]
   * @param {number} [far=Infinity]
   * @returns {Intersection|null}
   */
  raycastFirst(ray, materialOrSide = FrontSide, near = 0, far = Infinity) {
    const roots = this._roots;
    let closestResult = null;
    const raycastFirstFunc = this.indirect ? raycastFirst_indirect : raycastFirst;
    for (let i = 0, l = roots.length; i < l; i++) {
      const result = raycastFirstFunc(this, i, materialOrSide, ray, near, far);
      if (result != null && (closestResult == null || result.distance < closestResult.distance)) {
        closestResult = result;
      }
    }
    return closestResult;
  }
  /**
   * Returns whether or not the mesh intersects the given geometry.
   *
   * The `geometryToBvh` parameter is the transform of the geometry in the BVH's local frame.
   *
   * Performance improves considerably if the provided geometry also has a `boundsTree`.
   *
   * @param {BufferGeometry} otherGeometry
   * @param {Matrix4} geometryToBvh - Transform of `otherGeometry` into the local space of
   *   this BVH.
   * @returns {boolean}
   */
  intersectsGeometry(otherGeometry, geomToMesh) {
    let result = false;
    const roots = this._roots;
    const intersectsGeometryFunc = this.indirect ? intersectsGeometry_indirect : intersectsGeometry;
    for (let i = 0, l = roots.length; i < l; i++) {
      result = intersectsGeometryFunc(this, i, otherGeometry, geomToMesh);
      if (result) {
        break;
      }
    }
    return result;
  }
  /**
   * A generalized cast function that can be used to implement intersection logic for custom
   * shapes. This is used internally for `intersectsBox`, `intersectsSphere`, and more. The
   * function returns as soon as a triangle has been reported as intersected and returns `true`
   * if a triangle has been intersected.
   *
   * @param {Object} callbacks
   * @param {IntersectsBoundsCallback} callbacks.intersectsBounds
   * @param {IntersectsTriangleCallback} [callbacks.intersectsTriangle]
   * @param {IntersectsRangeCallback} [callbacks.intersectsRange]
   * @param {BoundsTraverseOrderCallback} [callbacks.boundsTraverseOrder]
   * @returns {boolean}
   */
  shapecast(callbacks) {
    const triangle4 = ExtendedTrianglePool.getPrimitive();
    const result = super.shapecast(
      {
        ...callbacks,
        intersectsPrimitive: callbacks.intersectsTriangle,
        scratchPrimitive: triangle4,
        // TODO: is the performance significant enough for the added complexity here?
        // can we just use one function?
        iterate: this.indirect ? iterateOverTriangles_indirect : iterateOverTriangles
      }
    );
    ExtendedTrianglePool.releasePrimitive(triangle4);
    return result;
  }
  /**
   * A generalized cast function that traverses two BVH structures simultaneously to perform
   * intersection tests between them. This is used internally by `intersectsGeometry`. The
   * function returns `true` as soon as a triangle pair has been reported as intersected by
   * the callbacks.
   *
   * `matrixToLocal` is a Matrix4 that transforms `otherBvh` into the local space of this BVH.
   * The other BVH's triangles are transformed by this matrix before intersection tests.
   *
   * @param {MeshBVH} otherBvh
   * @param {Matrix4} matrixToLocal - Transforms `otherBvh` into the local space of this BVH.
   * @param {Object} callbacks
   * @param {IntersectsRangesCallback} [callbacks.intersectsRanges]
   * @param {IntersectsTrianglesCallback} [callbacks.intersectsTriangles]
   * @returns {boolean}
   */
  bvhcast(otherBvh, matrixToLocal, callbacks) {
    let {
      intersectsRanges,
      intersectsTriangles
    } = callbacks;
    const triangle1 = ExtendedTrianglePool.getPrimitive();
    const indexAttr1 = this.geometry.index;
    const positionAttr1 = this.geometry.attributes.position;
    const assignTriangle1 = this.indirect ? (i1) => {
      const ti = this.resolveTriangleIndex(i1);
      setTriangle(triangle1, ti * 3, indexAttr1, positionAttr1);
    } : (i1) => {
      setTriangle(triangle1, i1 * 3, indexAttr1, positionAttr1);
    };
    const triangle23 = ExtendedTrianglePool.getPrimitive();
    const indexAttr2 = otherBvh.geometry.index;
    const positionAttr2 = otherBvh.geometry.attributes.position;
    const assignTriangle2 = otherBvh.indirect ? (i2) => {
      const ti2 = otherBvh.resolveTriangleIndex(i2);
      setTriangle(triangle23, ti2 * 3, indexAttr2, positionAttr2);
    } : (i2) => {
      setTriangle(triangle23, i2 * 3, indexAttr2, positionAttr2);
    };
    if (intersectsTriangles) {
      if (!(otherBvh instanceof _MeshBVH)) {
        throw new Error('MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.');
      }
      const iterateOverDoubleTriangles = (offset1, count1, offset2, count2, depth1, nodeIndex1, depth2, nodeIndex2) => {
        for (let i2 = offset2, l2 = offset2 + count2; i2 < l2; i2++) {
          assignTriangle2(i2);
          triangle23.a.applyMatrix4(matrixToLocal);
          triangle23.b.applyMatrix4(matrixToLocal);
          triangle23.c.applyMatrix4(matrixToLocal);
          triangle23.needsUpdate = true;
          for (let i1 = offset1, l1 = offset1 + count1; i1 < l1; i1++) {
            assignTriangle1(i1);
            triangle1.needsUpdate = true;
            if (intersectsTriangles(triangle1, triangle23, i1, i2, depth1, nodeIndex1, depth2, nodeIndex2)) {
              return true;
            }
          }
        }
        return false;
      };
      if (intersectsRanges) {
        const originalIntersectsRanges = intersectsRanges;
        intersectsRanges = function(offset1, count1, offset2, count2, depth1, nodeIndex1, depth2, nodeIndex2) {
          if (!originalIntersectsRanges(offset1, count1, offset2, count2, depth1, nodeIndex1, depth2, nodeIndex2)) {
            return iterateOverDoubleTriangles(offset1, count1, offset2, count2, depth1, nodeIndex1, depth2, nodeIndex2);
          }
          return true;
        };
      } else {
        intersectsRanges = iterateOverDoubleTriangles;
      }
    }
    return super.bvhcast(otherBvh, matrixToLocal, { intersectsRanges });
  }
  /* Derived Cast Functions */
  /**
   * Returns whether or not the mesh intersects the given box.
   *
   * The `boxToBvh` parameter is the transform of the box in the meshes frame.
   *
   * @param {Box3} box
   * @param {Matrix4} boxToBvh - Transform of the box in the local space of this BVH.
   * @returns {boolean}
   */
  intersectsBox(box, boxToMesh) {
    _obb.set(box.min, box.max, boxToMesh);
    _obb.needsUpdate = true;
    return this.shapecast(
      {
        intersectsBounds: (box2) => _obb.intersectsBox(box2),
        intersectsTriangle: (tri) => _obb.intersectsTriangle(tri)
      }
    );
  }
  /**
   * Returns whether or not the mesh intersects the given sphere.
   *
   * @param {Sphere} sphere
   * @returns {boolean}
   */
  intersectsSphere(sphere) {
    return this.shapecast(
      {
        intersectsBounds: (box) => sphere.intersectsBox(box),
        intersectsTriangle: (tri) => tri.intersectsSphere(sphere)
      }
    );
  }
  /**
   * Computes the closest distance from the geometry to the mesh and puts the closest point on
   * the mesh in `target1` (in the frame of the BVH) and the closest point on the other
   * geometry in `target2` (in the geometry frame). If `target1` is not provided a new Object
   * is created and returned from the function.
   *
   * The `geometryToBvh` parameter is the transform of the geometry in the BVH's local frame.
   *
   * If a point is found that is closer than `minThreshold` then the function will return that
   * result early. Any triangles or points outside of `maxThreshold` are ignored. If no point
   * is found within the min / max thresholds then `null` is returned and the target objects
   * are not modified.
   *
   * The returned faceIndex in `target1` and `target2` can be used with the standalone function
   * `getTriangleHitPointInfo` to obtain more information like UV coordinates, triangle normal
   * and materialIndex.
   *
   * @note This function can be very slow if `geometry` does not have a `geometry.boundsTree`
   * computed.
   *
   * @param {BufferGeometry} otherGeometry
   * @param {Matrix4} geometryToBvh - Transform of `otherGeometry` into the local space of
   *   this BVH.
   * @param {HitPointInfo} [target1={}]
   * @param {HitPointInfo} [target2={}]
   * @param {number} [minThreshold=0]
   * @param {number} [maxThreshold=Infinity]
   * @returns {HitPointInfo|null}
   */
  closestPointToGeometry(otherGeometry, geometryToBvh, target1 = {}, target2 = {}, minThreshold = 0, maxThreshold = Infinity) {
    const closestPointToGeometryFunc = this.indirect ? closestPointToGeometry_indirect : closestPointToGeometry;
    return closestPointToGeometryFunc(
      this,
      otherGeometry,
      geometryToBvh,
      target1,
      target2,
      minThreshold,
      maxThreshold
    );
  }
  /**
   * Computes the closest distance from the point to the mesh and gives additional information
   * in `target`. The target can be left undefined to default to a new object which is
   * ultimately returned by the function.
   *
   * If a point is found that is closer than `minThreshold` then the function will return that
   * result early. Any triangles or points outside of `maxThreshold` are ignored. If no point
   * is found within the min / max thresholds then `null` is returned and the `target` object
   * is not modified.
   *
   * The returned faceIndex can be used with the standalone function `getTriangleHitPointInfo`
   * to obtain more information like UV coordinates, triangle normal and materialIndex.
   *
   * @param {Vector3} point
   * @param {HitPointInfo} [target={}]
   * @param {number} [minThreshold=0]
   * @param {number} [maxThreshold=Infinity]
   * @returns {HitPointInfo|null}
   */
  closestPointToPoint(point, target = {}, minThreshold = 0, maxThreshold = Infinity) {
    return closestPointToPoint(
      this,
      point,
      target,
      minThreshold,
      maxThreshold
    );
  }
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/ExtensionUtilities.js
import { Mesh, Points, Line, LineLoop, LineSegments, Sphere, BatchedMesh, REVISION as REVISION2 } from "three";
var IS_REVISION_166 = parseInt(REVISION2) >= 166;
var _raycastFunctions = {
  "Mesh": Mesh.prototype.raycast,
  "Line": Line.prototype.raycast,
  "LineSegments": LineSegments.prototype.raycast,
  "LineLoop": LineLoop.prototype.raycast,
  "Points": Points.prototype.raycast,
  "BatchedMesh": BatchedMesh.prototype.raycast
};
var _mesh = /* @__PURE__ */ new Mesh();
var _batchIntersects = [];
function acceleratedRaycast(raycaster, intersects) {
  if (this.isBatchedMesh) {
    acceleratedBatchedMeshRaycast.call(this, raycaster, intersects);
  } else {
    const { geometry } = this;
    if (geometry.boundsTree) {
      geometry.boundsTree.raycastObject3D(this, raycaster, intersects);
    } else {
      let raycastFunction;
      if (this instanceof Mesh) {
        raycastFunction = _raycastFunctions.Mesh;
      } else if (this instanceof LineSegments) {
        raycastFunction = _raycastFunctions.LineSegments;
      } else if (this instanceof LineLoop) {
        raycastFunction = _raycastFunctions.LineLoop;
      } else if (this instanceof Line) {
        raycastFunction = _raycastFunctions.Line;
      } else if (this instanceof Points) {
        raycastFunction = _raycastFunctions.Points;
      } else {
        throw new Error("BVH: Fallback raycast function not found.");
      }
      raycastFunction.call(this, raycaster, intersects);
    }
  }
}
function acceleratedBatchedMeshRaycast(raycaster, intersects) {
  if (this.boundsTrees) {
    const boundsTrees = this.boundsTrees;
    const drawInfo = this._drawInfo || this._instanceInfo;
    const drawRanges = this._drawRanges || this._geometryInfo;
    const matrixWorld = this.matrixWorld;
    _mesh.material = this.material;
    _mesh.geometry = this.geometry;
    const oldBoundsTree = _mesh.geometry.boundsTree;
    const oldDrawRange = _mesh.geometry.drawRange;
    if (_mesh.geometry.boundingSphere === null) {
      _mesh.geometry.boundingSphere = new Sphere();
    }
    for (let i = 0, l = drawInfo.length; i < l; i++) {
      if (!this.getVisibleAt(i)) {
        continue;
      }
      const geometryId = drawInfo[i].geometryIndex;
      _mesh.geometry.boundsTree = boundsTrees[geometryId];
      this.getMatrixAt(i, _mesh.matrixWorld).premultiply(matrixWorld);
      if (!_mesh.geometry.boundsTree) {
        this.getBoundingBoxAt(geometryId, _mesh.geometry.boundingBox);
        this.getBoundingSphereAt(geometryId, _mesh.geometry.boundingSphere);
        const drawRange = drawRanges[geometryId];
        _mesh.geometry.setDrawRange(drawRange.start, drawRange.count);
      }
      _mesh.raycast(raycaster, _batchIntersects);
      for (let j = 0, l2 = _batchIntersects.length; j < l2; j++) {
        const intersect = _batchIntersects[j];
        intersect.object = this;
        intersect.batchId = i;
        intersects.push(intersect);
      }
      _batchIntersects.length = 0;
    }
    _mesh.geometry.boundsTree = oldBoundsTree;
    _mesh.geometry.drawRange = oldDrawRange;
    _mesh.material = null;
    _mesh.geometry = null;
  } else {
    _raycastFunctions.BatchedMesh.call(this, raycaster, intersects);
  }
}
function computeBoundsTree(options = {}) {
  const { type = MeshBVH } = options;
  this.boundsTree = new type(this, options);
  return this.boundsTree;
}
function disposeBoundsTree() {
  this.boundsTree = null;
}

// ../opt/pillowfort/web-kit/platform.ts
var HOST_STORAGE_TIMEOUT_MS = 2e3;
var timedOutStorages = /* @__PURE__ */ new WeakSet();
function getPillowfort() {
  return globalThis.pillowfort;
}
function callHostStorage(storage, fn) {
  if (timedOutStorages.has(storage)) {
    return Promise.reject(new Error("Host storage timed out"));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      timedOutStorages.add(storage);
      console.warn(
        "[web-kit] host storage timed out; falling back to localStorage for this session."
      );
      reject(new Error("Host storage timed out"));
    }, HOST_STORAGE_TIMEOUT_MS);
    Promise.resolve().then(fn).then(
      (value) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve(value);
        }
      },
      (err) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(err);
        }
      }
    );
  });
}
function readLocalStorage(key, defaultValue) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw === null || raw === void 0) return defaultValue;
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}
function writeLocalStorage(key, value) {
  try {
    if (value === void 0) {
      globalThis.localStorage?.removeItem(key);
      return;
    }
    const serialized = JSON.stringify(value);
    if (serialized !== void 0) {
      globalThis.localStorage?.setItem(key, serialized);
    }
  } catch {
  }
}
async function loadState(key, defaultValue) {
  const storage = getPillowfort()?.storage;
  if (storage?.get) {
    try {
      const value = await callHostStorage(
        storage,
        () => storage.get(key, defaultValue)
      );
      return value === null || value === void 0 ? defaultValue : value;
    } catch {
    }
  }
  return readLocalStorage(key, defaultValue);
}
async function saveState(key, value) {
  const storage = getPillowfort()?.storage;
  if (storage?.set) {
    try {
      return await callHostStorage(storage, () => storage.set(key, value));
    } catch {
    }
  }
  writeLocalStorage(key, value);
  return value;
}

// ../opt/pillowfort/web-kit/audio.ts
function clamp01(v) {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}
async function readSavedMute(key) {
  const val = await loadState(key, null);
  return typeof val === "boolean" ? val : null;
}
function writeSavedMute(key, muted) {
  void saveState(key, muted);
}
function createAudio(options = {}) {
  let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
  let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
  let muted = Boolean(options.muted ?? false);
  const muteStorageKey = options.muteStorageKey;
  const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
  const now = options.now ?? (() => performance.now());
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;
  let disposed = false;
  let muteExplicitlySet = false;
  const rawBytes = /* @__PURE__ */ new Map();
  const decoded = /* @__PURE__ */ new Map();
  const pendingLoads = /* @__PURE__ */ new Map();
  const registeredKeys = /* @__PURE__ */ new Set();
  const pendingDecodes = /* @__PURE__ */ new Map();
  const lastSfxAt = /* @__PURE__ */ new Map();
  let currentBgm = null;
  let pendingBgm = null;
  let loadingBgmKey = null;
  let bgmGeneration = 0;
  if (muteStorageKey) {
    void readSavedMute(muteStorageKey).then((saved) => {
      if (!disposed && !muteExplicitlySet && saved !== null) {
        muted = saved;
        syncGains();
      }
    });
  }
  function syncGains() {
    if (masterGain) masterGain.gain.value = muted ? 0 : 1;
    if (bgmGain) bgmGain.gain.value = bgmVolume;
    if (sfxGain) sfxGain.gain.value = sfxVolume;
  }
  function ensureContext() {
    if (disposed) return null;
    if (ctx) return ctx;
    const ctor = options.createContext ?? (() => {
      const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AudioCtx) throw new Error("AudioContext unavailable");
      return new AudioCtx();
    });
    try {
      ctx = ctor();
      masterGain = ctx.createGain();
      bgmGain = ctx.createGain();
      sfxGain = ctx.createGain();
      bgmGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      syncGains();
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }
  async function fetchBytes(url) {
    try {
      const res = await fetch(String(url));
      if (!res.ok) return null;
      return await res.arrayBuffer();
    } catch {
      return null;
    }
  }
  async function resolveBuffer(keyOrUrl) {
    if (disposed) return null;
    const cached = decoded.get(keyOrUrl);
    if (cached) return cached;
    const inflight = pendingDecodes.get(keyOrUrl);
    if (inflight) return inflight;
    const task = (async () => {
      try {
        const pendingLoad = pendingLoads.get(keyOrUrl);
        if (pendingLoad) {
          await pendingLoad;
          if (disposed) return null;
          const afterLoad = decoded.get(keyOrUrl);
          if (afterLoad) return afterLoad;
        }
        const audioCtx = ensureContext();
        if (!audioCtx) return null;
        let bytes = rawBytes.get(keyOrUrl);
        if (!bytes) {
          if (registeredKeys.has(keyOrUrl)) return null;
          const fetched = await fetchBytes(keyOrUrl);
          if (!fetched || disposed) return null;
          bytes = fetched;
        }
        const buf = await audioCtx.decodeAudioData(bytes.slice(0));
        if (disposed) return null;
        rawBytes.delete(keyOrUrl);
        decoded.set(keyOrUrl, buf);
        return buf;
      } catch {
        rawBytes.delete(keyOrUrl);
        return null;
      } finally {
        pendingDecodes.delete(keyOrUrl);
      }
    })();
    pendingDecodes.set(keyOrUrl, task);
    return task;
  }
  function stopBgm(fadeMs = 0) {
    bgmGeneration++;
    pendingBgm = null;
    loadingBgmKey = null;
    if (!currentBgm) return;
    const active = currentBgm;
    currentBgm = null;
    try {
      if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        active.gain.gain.cancelScheduledValues?.(t);
        active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
        active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
        active.source.stop(t + fadeMs / 1e3);
      } else {
        active.source.stop();
      }
    } catch {
    }
  }
  function startBgmNow(key, opts, gen) {
    loadingBgmKey = key;
    void resolveBuffer(key).then((buffer) => {
      if (gen === bgmGeneration && loadingBgmKey === key) {
        loadingBgmKey = null;
      }
      if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
        return;
      }
      if (ctx.state === "suspended") {
        pendingBgm = { key, opts };
        return;
      }
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      const targetVol = clamp01(opts.volume ?? 1);
      source.buffer = buffer;
      source.loop = opts.loop ?? true;
      source.connect(gain);
      gain.connect(bgmGain);
      const fadeMs = Math.max(0, opts.fadeMs ?? 0);
      if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        gain.gain.setValueAtTime?.(0, t);
        gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
      } else {
        gain.gain.value = targetVol;
      }
      source.onended = () => {
        if (currentBgm?.source === source) {
          currentBgm = null;
        }
      };
      source.start();
      currentBgm = { key, source, gain };
    });
  }
  function playBgm(keyOrUrl, opts = {}) {
    if (disposed) return;
    if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
    stopBgm(opts.fadeMs ?? 0);
    const gen = ++bgmGeneration;
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state === "suspended") {
      pendingBgm = { key: keyOrUrl, opts };
      return;
    }
    startBgmNow(keyOrUrl, opts, gen);
  }
  async function unlock() {
    if (disposed) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      try {
        await audioCtx.resume();
      } catch {
        return;
      }
    }
    if (audioCtx.state === "running") {
      abort.abort();
      if (pendingBgm && !disposed) {
        const { key, opts } = pendingBgm;
        pendingBgm = null;
        startBgmNow(key, opts, bgmGeneration);
      }
    }
  }
  const abort = new AbortController();
  const win = globalThis.window;
  if (win?.addEventListener) {
    const onGesture = () => {
      void unlock();
    };
    win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
    win.addEventListener("keydown", onGesture, { signal: abort.signal });
  }
  return {
    get context() {
      return ctx;
    },
    get bgmGain() {
      return bgmGain;
    },
    get sfxGain() {
      return sfxGain;
    },
    unlock,
    async load(tracks) {
      if (disposed) return { loaded: [], failed: Object.keys(tracks) };
      const loaded = [];
      const failed = [];
      await Promise.all(
        Object.entries(tracks).map(([key, url]) => {
          registeredKeys.add(key);
          const task = (async () => {
            const bytes = await fetchBytes(url);
            if (!bytes || disposed) {
              failed.push(key);
              return;
            }
            if (ctx) {
              try {
                const buf = await ctx.decodeAudioData(bytes.slice(0));
                if (disposed) {
                  failed.push(key);
                  return;
                }
                decoded.set(key, buf);
                loaded.push(key);
                return;
              } catch {
                failed.push(key);
                return;
              }
            }
            rawBytes.set(key, bytes);
            loaded.push(key);
          })();
          const tracked = task.finally(() => {
            if (pendingLoads.get(key) === tracked) {
              pendingLoads.delete(key);
            }
          });
          pendingLoads.set(key, tracked);
          return tracked;
        })
      );
      return { loaded, failed };
    },
    playBgm,
    stopBgm,
    playSfx(keyOrUrl, opts = {}) {
      if (disposed || muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
      const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
      const t = now();
      const prev = lastSfxAt.get(keyOrUrl);
      if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
      lastSfxAt.set(keyOrUrl, t);
      void resolveBuffer(keyOrUrl).then((buffer) => {
        if (disposed || muted || !buffer || !ctx || !sfxGain) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        const baseRate = opts.rate ?? 1;
        const jitter = opts.jitter ?? 0;
        if (source.playbackRate) {
          source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
        }
        gain.gain.value = clamp01(opts.volume ?? 1);
        source.connect(gain);
        gain.connect(sfxGain);
        source.start();
      });
    },
    setMuted(next) {
      muteExplicitlySet = true;
      muted = Boolean(next);
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
    },
    toggleMute() {
      muteExplicitlySet = true;
      muted = !muted;
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      return muted;
    },
    isMuted: () => muted,
    setBgmVolume(volume) {
      bgmVolume = clamp01(volume);
      syncGains();
    },
    setSfxVolume(volume) {
      sfxVolume = clamp01(volume);
      syncGains();
    },
    dispose() {
      disposed = true;
      stopBgm();
      abort.abort();
      const toClose = ctx;
      ctx = null;
      masterGain = null;
      bgmGain = null;
      sfxGain = null;
      void toClose?.close?.().catch(() => {
      });
    }
  };
}

// src/geo.ts
import * as THREE from "three";
var GLOBE_RADIUS = 5;
var DEG2RAD = Math.PI / 180;
var RAD2DEG = 180 / Math.PI;
function latLonToVec3(lat, lon, radius = GLOBE_RADIUS) {
  const latR = lat * DEG2RAD;
  const lonR = lon * DEG2RAD;
  const cosLat = Math.cos(latR);
  return new THREE.Vector3(
    radius * cosLat * Math.cos(lonR),
    radius * Math.sin(latR),
    -radius * cosLat * Math.sin(lonR)
  );
}
function vec3ToLatLon(v) {
  const len = v.length();
  if (len < 1e-6) return { lat: 0, lon: 0 };
  const lat = Math.asin(THREE.MathUtils.clamp(v.y / len, -1, 1)) * RAD2DEG;
  const lon = Math.atan2(-v.z, v.x) * RAD2DEG;
  return { lat, lon };
}
function greatCircleDistanceDeg(a, b) {
  const va = latLonToVec3(a.lat, a.lon, 1);
  const vb = latLonToVec3(b.lat, b.lon, 1);
  const dot = THREE.MathUtils.clamp(va.dot(vb), -1, 1);
  return Math.acos(dot) * RAD2DEG;
}
function greatCircleArcPoints(from, to, segments = 48, baseRadius = GLOBE_RADIUS + 0.06, maxLift = 1.15) {
  const va = latLonToVec3(from.lat, from.lon, 1).normalize();
  const vb = latLonToVec3(to.lat, to.lon, 1).normalize();
  const omega = Math.acos(THREE.MathUtils.clamp(va.dot(vb), -1, 1));
  const sinOmega = Math.sin(omega);
  const lift = Math.min(maxLift, 0.25 + omega / Math.PI * maxLift);
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let dir;
    if (sinOmega < 1e-4) {
      dir = va.clone().lerp(vb, t).normalize();
    } else {
      const s0 = Math.sin((1 - t) * omega) / sinOmega;
      const s1 = Math.sin(t * omega) / sinOmega;
      dir = va.clone().multiplyScalar(s0).addScaledVector(vb, s1).normalize();
    }
    const altitude = baseRadius + Math.sin(Math.PI * t) * lift;
    pts.push(dir.multiplyScalar(altitude));
  }
  return pts;
}
function formatCoords(lat, lon) {
  const la = Math.round(Math.abs(lat));
  const lo = Math.round(Math.abs(lon));
  const ns = lat >= 0 ? "N" : "S";
  const ew = lon >= 0 ? "E" : "W";
  return `${la}\xB0 ${ns}, ${lo}\xB0 ${ew}`;
}
function findNearestHub(target) {
  let best = RESCUE_HUBS[0];
  let bestDist = Infinity;
  for (const hub of RESCUE_HUBS) {
    const d = greatCircleDistanceDeg(hub, target);
    if (d < bestDist) {
      bestDist = d;
      best = hub;
    }
  }
  return best;
}
function evaluateDispatch(pin, mission, streak) {
  const dist = greatCircleDistanceDeg(pin, { lat: mission.lat, lon: mission.lon });
  const targetN = mission.lat >= 0;
  const targetE = mission.lon >= 0;
  const pinN = pin.lat >= 0;
  const pinE = pin.lon >= 0;
  const latMeaningful = Math.abs(mission.lat) >= 6;
  const lonMeaningful = Math.abs(mission.lon) >= 6 && Math.abs(mission.lon) <= 174;
  const swappedNS = latMeaningful && targetN !== pinN;
  const swappedEW = lonMeaningful && targetE !== pinE;
  if (dist <= mission.toleranceDeg && !swappedNS && !swappedEW) {
    const precisionBonus = Math.round(Math.max(0, 1 - dist / mission.toleranceDeg) * 50);
    const streakBonus = Math.min(streak, 6) * 25;
    const points = 100 + precisionBonus + streakBonus;
    const fuelDelta = streak >= 2 ? 5 : 0;
    const tag = dist <= 3.5 ? "PINPOINT RESCUE!" : "TARGET RESCUED!";
    return {
      success: true,
      distanceDeg: dist,
      swappedNS: false,
      swappedEW: false,
      pointsAwarded: points,
      fuelDelta,
      message: `${tag} +${points} pts${fuelDelta > 0 ? " (+5% Fuel)" : ""}`
    };
  }
  const fuelPenalty = mission.id === 1 ? -20 : -25;
  let message = "";
  if (swappedNS && swappedEW) {
    message = `WRONG HEMISPHERES! Sent to ${pinN ? "North" : "South"}/${pinE ? "East" : "West"} instead of ${targetN ? "North" : "South"}/${targetE ? "East" : "West"} (${fuelPenalty}% Fuel)`;
  } else if (swappedNS) {
    message = `WRONG HEMISPHERE! Sent ${pinN ? "NORTH" : "SOUTH"} of Equator instead of ${targetN ? "NORTH" : "SOUTH"} (${fuelPenalty}% Fuel)`;
  } else if (swappedEW) {
    message = `WRONG HEMISPHERE! Sent ${pinE ? "EAST" : "WEST"} of Prime Meridian instead of ${targetE ? "EAST" : "WEST"} (${fuelPenalty}% Fuel)`;
  } else {
    message = `OFF TARGET by ${Math.round(dist)}\xB0 \u2014 Check the grid lines and re-pin (${fuelPenalty}% Fuel)`;
  }
  return {
    success: false,
    distanceDeg: dist,
    swappedNS,
    swappedEW,
    pointsAwarded: 0,
    fuelDelta: fuelPenalty,
    message
  };
}
var RESCUE_HUBS = [
  { id: "azores", name: "Azores Base", lat: 38, lon: -27 },
  { id: "singapore", name: "Singapore Hub", lat: 2, lon: 104 },
  { id: "honolulu", name: "Pacific Base", lat: 21, lon: -158 },
  { id: "capetown", name: "Cape Station", lat: -34, lon: 18 },
  { id: "auckland", name: "Tasman Base", lat: -37, lon: 175 },
  { id: "reykjavik", name: "Arctic Base", lat: 64, lon: -22 }
];
var CURATED_MISSIONS = [
  // Call 1: Gentle intro near Equator & Prime Meridian
  {
    vessel: "Weather Balloon",
    region: "West African Coast",
    lat: 15,
    lon: 15,
    maritime: false,
    tutorialHint: "Trace 15\xB0 North of the gold Equator, then 15\xB0 East of the rose Prime Meridian."
  },
  // Call 2: North-West hemisphere
  {
    vessel: "Research Plane",
    region: "North Atlantic",
    lat: 30,
    lon: -45,
    maritime: false,
    tutorialHint: "North of the Equator, West (left) of the Prime Meridian."
  },
  // Call 3: South-East hemisphere
  {
    vessel: "Cargo Vessel",
    region: "Indian Ocean",
    lat: -30,
    lon: 90,
    maritime: true
  },
  // Call 4: South-West hemisphere
  {
    vessel: "Sailing Yacht",
    region: "South Atlantic",
    lat: -23,
    lon: -43,
    maritime: true
  },
  // Call 5: Classic prompt coordinates (Tokyo Bay)
  {
    vessel: "Cargo Vessel",
    region: "Tokyo Bay Approach",
    lat: 35,
    lon: 139,
    maritime: true
  },
  // Call 6: Andaman Sea (from prompt)
  {
    vessel: "Fishing Trawler",
    region: "Andaman Sea",
    lat: 16,
    lon: 96,
    maritime: true
  },
  // Call 7: Pacific Coast NW
  {
    vessel: "Survey Seaplane",
    region: "Eastern Pacific",
    lat: 38,
    lon: -122,
    maritime: false
  },
  // Call 8: Sydney / Tasman Sea SE
  {
    vessel: "Catamaran",
    region: "Tasman Sea",
    lat: -34,
    lon: 151,
    maritime: true
  },
  // Call 9: Peru Trench SW
  {
    vessel: "Ocean Buoy Tender",
    region: "Southeast Pacific",
    lat: -12,
    lon: -77,
    maritime: true
  },
  // Call 10: Cape of Good Hope SE
  {
    vessel: "Container Ship",
    region: "Cape Agulhas",
    lat: -35,
    lon: 20,
    maritime: true
  },
  // Call 11: Mid-Pacific NW
  {
    vessel: "Charter Seaplane",
    region: "Central Pacific",
    lat: 21,
    lon: -158,
    maritime: false
  },
  // Call 12: North Atlantic High Lat
  {
    vessel: "Icebreaker Support",
    region: "Denmark Strait",
    lat: 60,
    lon: -30,
    maritime: true
  },
  // Call 13: Arabian Sea NE
  {
    vessel: "Supply Tanker",
    region: "Arabian Sea",
    lat: 18,
    lon: 65,
    maritime: true
  },
  // Call 14: Southern Ocean SW
  {
    vessel: "Expedition Craft",
    region: "Drake Passage",
    lat: -54,
    lon: -66,
    maritime: true
  }
];
function createMission(callNumber) {
  let tpl;
  if (callNumber <= CURATED_MISSIONS.length) {
    tpl = CURATED_MISSIONS[callNumber - 1];
  } else {
    const idx = (callNumber - 1) % CURATED_MISSIONS.length;
    const base = CURATED_MISSIONS[idx];
    const jitterLat = callNumber * 17 % 15 - 7;
    const jitterLon = callNumber * 29 % 21 - 10;
    tpl = {
      ...base,
      lat: THREE.MathUtils.clamp(base.lat + jitterLat, -65, 65),
      lon: THREE.MathUtils.clamp(base.lon + jitterLon, -165, 165),
      tutorialHint: void 0
    };
  }
  const toleranceDeg = callNumber === 1 ? 12 : callNumber <= 3 ? 10 : callNumber <= 6 ? 8.5 : 7.5;
  const hasFog = callNumber >= 4 && callNumber % 2 === 0;
  const hasCurrent = callNumber >= 5 && tpl.maritime && callNumber % 2 === 1;
  const driftSignLat = callNumber % 4 < 2 ? 1 : -1;
  const driftSignLon = callNumber % 3 === 0 ? -1 : 1;
  return {
    id: callNumber,
    callsign: `SAR-${String(callNumber).padStart(2, "0")}`,
    vessel: `${tpl.vessel} \u2014 ${tpl.region}`,
    region: tpl.region,
    lat: tpl.lat,
    lon: tpl.lon,
    baseLat: tpl.lat,
    baseLon: tpl.lon,
    toleranceDeg,
    hasFog,
    hasCurrent,
    driftLatPerSec: hasCurrent ? driftSignLat * 0.28 : 0,
    driftLonPerSec: hasCurrent ? driftSignLon * 0.36 : 0,
    tutorialHint: tpl.tutorialHint
  };
}

// src/globe.ts
import * as THREE2 from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
var DEG2RAD2 = Math.PI / 180;
var GlobeWorld = class {
  root = new THREE2.Group();
  globeMesh;
  texturesToWarmup = [];
  earthMat;
  reticleGroup = new THREE2.Group();
  pinGroup = new THREE2.Group();
  activeLatRing;
  activeLonArc;
  equatorMesh;
  primeMeridianMesh;
  planeGroup = new THREE2.Group();
  planeProps = [];
  flightArcGroup = new THREE2.Group();
  pingGroup = new THREE2.Group();
  pingRing;
  wrongFlareGroup = new THREE2.Group();
  fogGroup = new THREE2.Group();
  currentGroup = new THREE2.Group();
  bezelGroup = new THREE2.Group();
  fogPatches = [];
  pingTimer = 0;
  pingIsSuccess = true;
  wrongFlareTimer = 0;
  equatorPulse = 0;
  primePulse = 0;
  patrolAngle = 0;
  time = 0;
  flight = null;
  constructor() {
    const sphereGeo = new THREE2.SphereGeometry(GLOBE_RADIUS, 72, 48);
    sphereGeo.computeBoundsTree();
    this.earthMat = new THREE2.MeshStandardMaterial({
      color: 16777215,
      roughness: 0.65,
      metalness: 0.08
    });
    this.globeMesh = new THREE2.Mesh(sphereGeo, this.earthMat);
    this.globeMesh.name = "EarthGlobe";
    this.root.add(this.globeMesh);
    const atmoGeo = new THREE2.SphereGeometry(GLOBE_RADIUS * 1.045, 48, 32);
    const atmoMat = new THREE2.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE2.AdditiveBlending,
      side: THREE2.BackSide,
      uniforms: {
        uColor: { value: new THREE2.Color(2676469) }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = 1.0 - max(0.0, dot(-vNormal, vViewDir));
          float glow = pow(rim, 3.2) * 0.72;
          gl_FragColor = vec4(uColor, glow);
        }
      `
    });
    const atmoMesh = new THREE2.Mesh(atmoGeo, atmoMat);
    this.root.add(atmoMesh);
    this.buildBackdrop();
    const { equator, prime } = this.buildGraticules();
    this.equatorMesh = equator;
    this.primeMeridianMesh = prime;
    const activeLatGeo = new THREE2.TorusGeometry(GLOBE_RADIUS + 0.032, 0.016, 8, 96);
    activeLatGeo.rotateX(Math.PI / 2);
    const activeLatMat = new THREE2.MeshBasicMaterial({
      color: 3728117,
      transparent: true,
      opacity: 0.85
    });
    this.activeLatRing = new THREE2.Mesh(activeLatGeo, activeLatMat);
    this.activeLatRing.visible = false;
    this.root.add(this.activeLatRing);
    const merPts = [];
    for (let i = 0; i <= 48; i++) {
      const lat = -90 + i / 48 * 180;
      merPts.push(latLonToVec3(lat, 0, GLOBE_RADIUS + 0.032));
    }
    const merCurve = new THREE2.CatmullRomCurve3(merPts);
    const activeLonGeo = new THREE2.TubeGeometry(merCurve, 48, 0.016, 6, false);
    const activeLonMat = new THREE2.MeshBasicMaterial({
      color: 3728117,
      transparent: true,
      opacity: 0.85
    });
    this.activeLonArc = new THREE2.Mesh(activeLonGeo, activeLonMat);
    this.activeLonArc.visible = false;
    this.root.add(this.activeLonArc);
    const retOuter = new THREE2.Mesh(
      new THREE2.RingGeometry(0.16, 0.21, 28),
      new THREE2.MeshBasicMaterial({
        color: 3728117,
        side: THREE2.DoubleSide,
        transparent: true,
        opacity: 0.9
      })
    );
    const retInner = new THREE2.Mesh(
      new THREE2.RingGeometry(0.03, 0.06, 16),
      new THREE2.MeshBasicMaterial({
        color: 16777215,
        side: THREE2.DoubleSide,
        transparent: true,
        opacity: 0.95
      })
    );
    this.reticleGroup.add(retOuter, retInner);
    this.reticleGroup.visible = false;
    this.root.add(this.reticleGroup);
    this.pinGroup.visible = false;
    this.root.add(this.pinGroup);
    this.root.add(this.planeGroup);
    this.root.add(this.flightArcGroup);
    const pingGeo = new THREE2.RingGeometry(0.18, 0.27, 36);
    const pingMat = new THREE2.MeshBasicMaterial({
      color: 2549386,
      side: THREE2.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    this.pingRing = new THREE2.Mesh(pingGeo, pingMat);
    this.pingGroup.add(this.pingRing);
    this.pingGroup.visible = false;
    this.root.add(this.pingGroup);
    this.buildWrongFlare();
    this.root.add(this.wrongFlareGroup);
    this.root.add(this.fogGroup);
    this.root.add(this.currentGroup);
  }
  async loadAssets() {
    const texLoader = new THREE2.TextureLoader();
    const gltfLoader = new GLTFLoader();
    const [albedo, roughness, planeGltf, hubGltf, pinGltf] = await Promise.all([
      texLoader.loadAsync("assets/textures/earth_albedo.png"),
      texLoader.loadAsync("assets/textures/earth_roughness.png"),
      gltfLoader.loadAsync("assets/models/rescue_plane.glb"),
      gltfLoader.loadAsync("assets/models/rescue_hub.glb"),
      gltfLoader.loadAsync("assets/models/distress_pin.glb")
    ]);
    albedo.colorSpace = THREE2.SRGBColorSpace;
    albedo.anisotropy = 8;
    roughness.anisotropy = 4;
    this.earthMat.map = albedo;
    this.earthMat.roughnessMap = roughness;
    this.earthMat.needsUpdate = true;
    this.texturesToWarmup.push(albedo, roughness);
    const planeModel = planeGltf.scene;
    planeModel.scale.setScalar(0.26);
    planeModel.rotation.y = Math.PI;
    this.planeProps = [];
    planeModel.traverse((obj) => {
      if (obj.name === "PropL" || obj.name === "PropR") {
        this.planeProps.push(obj);
      }
    });
    this.planeGroup.add(planeModel);
    const pinModel = pinGltf.scene;
    pinModel.scale.setScalar(0.42);
    pinModel.rotation.x = Math.PI / 2;
    this.pinGroup.add(pinModel);
    const hubTemplate = hubGltf.scene;
    for (const hub of RESCUE_HUBS) {
      const hubClone = hubTemplate.clone(true);
      hubClone.scale.setScalar(0.24);
      hubClone.rotation.x = Math.PI / 2;
      const wrapper = new THREE2.Group();
      const pos = latLonToVec3(hub.lat, hub.lon, GLOBE_RADIUS + 5e-3);
      wrapper.position.copy(pos);
      wrapper.lookAt(pos.clone().multiplyScalar(2));
      wrapper.add(hubClone);
      this.root.add(wrapper);
    }
  }
  buildBackdrop() {
    const starCount = 420;
    const positions = new Float32Array(starCount * 3);
    let seed = 1337;
    const rand = () => {
      seed = seed * 16807 % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < starCount; i++) {
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 34 + rand() * 24;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE2.BufferGeometry();
    starGeo.setAttribute("position", new THREE2.BufferAttribute(positions, 3));
    const starMat = new THREE2.PointsMaterial({
      color: 10082034,
      size: 0.14,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true
    });
    this.root.add(new THREE2.Points(starGeo, starMat));
    const bezel1 = new THREE2.Mesh(
      new THREE2.TorusGeometry(GLOBE_RADIUS * 1.24, 0.012, 8, 96),
      new THREE2.MeshBasicMaterial({
        color: 2525352,
        transparent: true,
        opacity: 0.25
      })
    );
    bezel1.rotation.x = Math.PI / 2;
    const bezel2 = new THREE2.Mesh(
      new THREE2.TorusGeometry(GLOBE_RADIUS * 1.32, 8e-3, 8, 96),
      new THREE2.MeshBasicMaterial({
        color: 1927816,
        transparent: true,
        opacity: 0.18
      })
    );
    bezel2.rotation.x = Math.PI / 2 + 0.28;
    bezel2.rotation.z = 0.22;
    this.bezelGroup.add(bezel1, bezel2);
    this.root.add(this.bezelGroup);
  }
  buildGraticules() {
    const r = GLOBE_RADIUS + 0.014;
    const gridPositions = [];
    for (let lat = -75; lat <= 75; lat += 15) {
      if (lat === 0) continue;
      const segs = 96;
      for (let i = 0; i < segs; i++) {
        const lon0 = -180 + i / segs * 360;
        const lon1 = -180 + (i + 1) / segs * 360;
        const p0 = latLonToVec3(lat, lon0, r);
        const p1 = latLonToVec3(lat, lon1, r);
        gridPositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      }
    }
    for (let lon = -165; lon <= 180; lon += 15) {
      if (lon === 0) continue;
      const segs = 64;
      for (let i = 0; i < segs; i++) {
        const lat0 = -85 + i / segs * 170;
        const lat1 = -85 + (i + 1) / segs * 170;
        const p0 = latLonToVec3(lat0, lon, r);
        const p1 = latLonToVec3(lat1, lon, r);
        gridPositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      }
    }
    const gridGeo = new THREE2.BufferGeometry();
    gridGeo.setAttribute("position", new THREE2.Float32BufferAttribute(gridPositions, 3));
    const gridMat = new THREE2.LineBasicMaterial({
      color: 3855851,
      transparent: true,
      opacity: 0.34
    });
    this.root.add(new THREE2.LineSegments(gridGeo, gridMat));
    const eqGeo = new THREE2.TorusGeometry(GLOBE_RADIUS + 0.024, 0.022, 8, 128);
    eqGeo.rotateX(Math.PI / 2);
    const eqMat = new THREE2.MeshBasicMaterial({
      color: 16758832,
      transparent: true,
      opacity: 0.92
    });
    const equator = new THREE2.Mesh(eqGeo, eqMat);
    this.root.add(equator);
    const pmPts = [];
    for (let i = 0; i <= 64; i++) {
      const lat = -90 + i / 64 * 180;
      pmPts.push(latLonToVec3(lat, 0, GLOBE_RADIUS + 0.024));
    }
    const pmGeo = new THREE2.TubeGeometry(new THREE2.CatmullRomCurve3(pmPts), 64, 0.022, 6, false);
    const pmMat = new THREE2.MeshBasicMaterial({
      color: 16734846,
      transparent: true,
      opacity: 0.92
    });
    const prime = new THREE2.Mesh(pmGeo, pmMat);
    this.root.add(prime);
    const labelR = GLOBE_RADIUS + 0.095;
    for (let lon = -150; lon <= 180; lon += 30) {
      if (lon === 0) {
        this.addDegreeSprite("0\xB0 EQ", 2.5, 0, labelR + 0.04, "#ffda66", "rgba(8,18,32,0.88)");
      } else {
        const txt = lon === 180 ? "180\xB0" : lon > 0 ? `${lon}\xB0E` : `${Math.abs(lon)}\xB0W`;
        this.addDegreeSprite(txt, 0, lon, labelR, "#ffcb6b", "rgba(6,16,30,0.78)");
      }
    }
    const latLabelMers = [0, 90, -90, 180];
    for (const lon of latLabelMers) {
      for (const lat of [-60, -30, 30, 60]) {
        const txt = lat > 0 ? `${lat}\xB0N` : `${Math.abs(lat)}\xB0S`;
        const col = lon === 0 ? "#ff94ac" : "#7ae9f7";
        this.addDegreeSprite(txt, lat, lon, labelR, col, "rgba(6,16,30,0.75)");
      }
    }
    return { equator, prime };
  }
  addDegreeSprite(text, lat, lon, radius, color, bgColor) {
    const canvas = document.createElement("canvas");
    canvas.width = 192;
    canvas.height = 56;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    const pad = 6;
    const w = canvas.width - pad * 2;
    const h = canvas.height - pad * 2;
    ctx.beginPath();
    ctx.roundRect(pad, pad, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 24px "Space Mono", monospace';
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
    const tex = new THREE2.CanvasTexture(canvas);
    tex.colorSpace = THREE2.SRGBColorSpace;
    const mat = new THREE2.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: true,
      depthWrite: false
    });
    const sprite = new THREE2.Sprite(mat);
    sprite.position.copy(latLonToVec3(lat, lon, radius));
    sprite.scale.set(0.72, 0.22, 1);
    this.root.add(sprite);
  }
  buildWrongFlare() {
    const barGeo = new THREE2.BoxGeometry(0.44, 0.075, 0.04);
    const barMat = new THREE2.MeshBasicMaterial({
      color: 16729943,
      transparent: true,
      opacity: 0.95
    });
    const b1 = new THREE2.Mesh(barGeo, barMat);
    b1.rotation.z = Math.PI / 4;
    const b2 = new THREE2.Mesh(barGeo, barMat);
    b2.rotation.z = -Math.PI / 4;
    this.wrongFlareGroup.add(b1, b2);
    this.wrongFlareGroup.visible = false;
  }
  setAimHighlight(coord, isPinned) {
    if (!coord) {
      this.activeLatRing.visible = false;
      this.activeLonArc.visible = false;
      this.reticleGroup.visible = false;
      return;
    }
    const latRad = coord.lat * DEG2RAD2;
    const rLat = Math.max(0.05, Math.cos(latRad));
    this.activeLatRing.visible = true;
    this.activeLatRing.position.y = Math.sin(latRad) * (GLOBE_RADIUS + 0.032);
    this.activeLatRing.scale.set(rLat, 1, rLat);
    this.activeLonArc.visible = true;
    this.activeLonArc.rotation.y = coord.lon * DEG2RAD2;
    const col = isPinned ? 16761917 : 3728117;
    this.activeLatRing.material.color.setHex(col);
    this.activeLonArc.material.color.setHex(col);
    const pos = latLonToVec3(coord.lat, coord.lon, GLOBE_RADIUS + 0.03);
    this.reticleGroup.visible = true;
    this.reticleGroup.position.copy(pos);
    this.reticleGroup.lookAt(pos.clone().multiplyScalar(2));
  }
  setPin(coord) {
    if (!coord) {
      this.pinGroup.visible = false;
      return;
    }
    const pos = latLonToVec3(coord.lat, coord.lon, GLOBE_RADIUS + 0.01);
    this.pinGroup.visible = true;
    this.pinGroup.position.copy(pos);
    this.pinGroup.lookAt(pos.clone().multiplyScalar(2));
  }
  setupEnvironmentForMission(mission) {
    this.clearEnvironment();
    if (mission.hasFog) {
      const fogTex = this.createFogTexture();
      const offsets = [
        [0, 0, 2.3],
        [7, 9, 1.9],
        [-8, 7, 1.85],
        [6, -10, 2],
        [-7, -8, 1.95]
      ];
      for (const [dLat, dLon, scale] of offsets) {
        const lat = THREE2.MathUtils.clamp(mission.lat + dLat, -80, 80);
        let lon = mission.lon + dLon;
        if (lon > 180) lon -= 360;
        if (lon < -180) lon += 360;
        const mat = new THREE2.SpriteMaterial({
          map: fogTex,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          color: 13691125
        });
        const sprite = new THREE2.Sprite(mat);
        sprite.position.copy(latLonToVec3(lat, lon, GLOBE_RADIUS + 0.16));
        sprite.scale.set(scale, scale, 1);
        this.fogGroup.add(sprite);
        this.fogPatches.push({
          sprite,
          lat,
          lon,
          baseOpacity: 0.78,
          currentOpacity: 0.78,
          scannedTimer: 0
        });
      }
    }
    if (mission.hasCurrent) {
      this.rebuildCurrentVisuals(mission);
    }
  }
  rebuildCurrentVisuals(mission) {
    while (this.currentGroup.children.length > 0) {
      const child = this.currentGroup.children.pop();
      if (child instanceof THREE2.Mesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    }
    if (!mission.hasCurrent) return;
    const dirLat = Math.sign(mission.driftLatPerSec || 1);
    const dirLon = Math.sign(mission.driftLonPerSec || 1);
    for (let i = -1; i <= 1; i++) {
      const startLat = THREE2.MathUtils.clamp(mission.lat + i * 3.5 - dirLat * 5, -80, 80);
      const startLon = mission.lon - i * 3 - dirLon * 6;
      const endLat = THREE2.MathUtils.clamp(startLat + dirLat * 10, -80, 80);
      const endLon = startLon + dirLon * 12;
      const pts = greatCircleArcPoints(
        { lat: startLat, lon: startLon },
        { lat: endLat, lon: endLon },
        16,
        GLOBE_RADIUS + 0.045,
        0.04
      );
      const curve = new THREE2.CatmullRomCurve3(pts);
      const tube = new THREE2.Mesh(
        new THREE2.TubeGeometry(curve, 16, 0.022, 6, false),
        new THREE2.MeshBasicMaterial({
          color: 3728117,
          transparent: true,
          opacity: 0.65
        })
      );
      this.currentGroup.add(tube);
    }
  }
  clearEnvironment() {
    while (this.fogGroup.children.length > 0) {
      const c = this.fogGroup.children.pop();
      if (c instanceof THREE2.Sprite) {
        c.material.dispose();
      }
    }
    this.fogPatches = [];
    while (this.currentGroup.children.length > 0) {
      const c = this.currentGroup.children.pop();
      if (c instanceof THREE2.Mesh) {
        c.geometry.dispose();
        c.material.dispose();
      }
    }
  }
  scanFogAt(coord) {
    let scannedAny = false;
    for (const patch of this.fogPatches) {
      const d = greatCircleDistanceDeg(coord, { lat: patch.lat, lon: patch.lon });
      if (d < 16) {
        if (patch.scannedTimer <= 0.1) scannedAny = true;
        patch.scannedTimer = 3.2;
      }
    }
    return scannedAny;
  }
  createFogTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, "rgba(220, 240, 255, 0.92)");
    grad.addColorStop(0.55, "rgba(175, 212, 235, 0.58)");
    grad.addColorStop(1, "rgba(150, 195, 225, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE2.CanvasTexture(c);
    tex.colorSpace = THREE2.SRGBColorSpace;
    return tex;
  }
  launchRescueFlight(hub, destination, success, swappedNS, swappedEW, onArrive, onComplete) {
    this.clearFlightArc();
    const dist = greatCircleDistanceDeg(hub, destination);
    const duration = THREE2.MathUtils.clamp(0.95 + dist / 95, 1, 2);
    const points = greatCircleArcPoints(hub, destination, 48, GLOBE_RADIUS + 0.14, 1.05);
    const curve = new THREE2.CatmullRomCurve3(points);
    const arcGeo = new THREE2.TubeGeometry(curve, 48, 0.025, 6, false);
    const arcMat = new THREE2.MeshBasicMaterial({
      color: success ? 2549386 : 16734846,
      transparent: true,
      opacity: 0.85
    });
    this.flightArcGroup.add(new THREE2.Mesh(arcGeo, arcMat));
    this.flight = {
      active: true,
      from: hub,
      to: destination,
      points,
      elapsed: 0,
      duration,
      success,
      arrived: false,
      lingerElapsed: 0,
      onArrive: () => {
        if (success) {
          this.triggerRadarPing(destination, true);
        } else {
          this.triggerWrongFlare(destination, swappedNS, swappedEW);
        }
        onArrive();
      },
      onComplete
    };
  }
  clearFlightArc() {
    while (this.flightArcGroup.children.length > 0) {
      const c = this.flightArcGroup.children.pop();
      if (c instanceof THREE2.Mesh) {
        c.geometry.dispose();
        c.material.dispose();
      }
    }
  }
  triggerRadarPing(coord, isSuccess) {
    const pos = latLonToVec3(coord.lat, coord.lon, GLOBE_RADIUS + 0.045);
    this.pingGroup.position.copy(pos);
    this.pingGroup.lookAt(pos.clone().multiplyScalar(2));
    this.pingGroup.visible = true;
    this.pingTimer = 1.4;
    this.pingIsSuccess = isSuccess;
    this.pingRing.material.color.setHex(
      isSuccess ? 2549386 : 16729943
    );
  }
  triggerWrongFlare(coord, swappedNS, swappedEW) {
    const pos = latLonToVec3(coord.lat, coord.lon, GLOBE_RADIUS + 0.07);
    this.wrongFlareGroup.position.copy(pos);
    this.wrongFlareGroup.lookAt(pos.clone().multiplyScalar(2));
    this.wrongFlareGroup.visible = true;
    this.wrongFlareTimer = 2;
    this.triggerRadarPing(coord, false);
    if (swappedNS) this.equatorPulse = 2.4;
    if (swappedEW) this.primePulse = 2.4;
  }
  update(dt, isTitleScreen) {
    this.time += dt;
    for (const prop of this.planeProps) {
      prop.rotation.z += dt * 36;
    }
    this.bezelGroup.rotation.y += dt * 0.06;
    if (this.equatorPulse > 0) {
      this.equatorPulse = Math.max(0, this.equatorPulse - dt);
      const pulse = 1 + Math.sin(this.time * 14) * 0.45 * (this.equatorPulse / 2.4);
      this.equatorMesh.scale.set(1, pulse * 1.4, 1);
    } else {
      this.equatorMesh.scale.set(1, 1, 1);
    }
    if (this.primePulse > 0) {
      this.primePulse = Math.max(0, this.primePulse - dt);
      const mat = this.primeMeridianMesh.material;
      mat.opacity = 0.72 + Math.sin(this.time * 14) * 0.28;
    } else {
      this.primeMeridianMesh.material.opacity = 0.92;
    }
    for (const patch of this.fogPatches) {
      if (patch.scannedTimer > 0) {
        patch.scannedTimer = Math.max(0, patch.scannedTimer - dt);
      }
      const targetOp = patch.scannedTimer > 0 ? 0.14 : patch.baseOpacity;
      patch.currentOpacity += (targetOp - patch.currentOpacity) * Math.min(1, dt * 5.5);
      patch.sprite.material.opacity = patch.currentOpacity;
    }
    if (this.pingTimer > 0) {
      this.pingTimer = Math.max(0, this.pingTimer - dt);
      const progress = 1 - this.pingTimer / 1.4;
      const scale = 1 + progress * (this.pingIsSuccess ? 5.2 : 3.6);
      this.pingRing.scale.setScalar(scale);
      this.pingRing.material.opacity = (1 - progress) * 0.92;
      if (this.pingTimer === 0) this.pingGroup.visible = false;
    }
    if (this.wrongFlareTimer > 0) {
      this.wrongFlareTimer = Math.max(0, this.wrongFlareTimer - dt);
      const pulse = 1 + Math.sin(this.time * 16) * 0.14;
      this.wrongFlareGroup.scale.setScalar(pulse);
      if (this.wrongFlareTimer === 0) this.wrongFlareGroup.visible = false;
    }
    if (this.flight && this.flight.active) {
      const f = this.flight;
      if (!f.arrived) {
        f.elapsed += dt;
        const t = Math.min(1, f.elapsed / f.duration);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const idxFloat = eased * (f.points.length - 1);
        const i0 = Math.min(f.points.length - 2, Math.floor(idxFloat));
        const frac = idxFloat - i0;
        const pos = f.points[i0].clone().lerp(f.points[i0 + 1], frac);
        const nextPos = f.points[Math.min(f.points.length - 1, i0 + 1)];
        const up = pos.clone().normalize();
        this.planeGroup.position.copy(pos);
        this.planeGroup.up.copy(up);
        this.planeGroup.lookAt(nextPos);
        if (t >= 1) {
          f.arrived = true;
          f.onArrive?.();
        }
      } else {
        f.lingerElapsed += dt;
        const center = latLonToVec3(f.to.lat, f.to.lon, GLOBE_RADIUS + 0.35);
        const normal = center.clone().normalize();
        const tangentA = new THREE2.Vector3(0, 1, 0).cross(normal);
        if (tangentA.lengthSq() < 0.01) tangentA.set(1, 0, 0).cross(normal);
        tangentA.normalize();
        const tangentB = normal.clone().cross(tangentA).normalize();
        const ang = f.lingerElapsed * 4.2;
        const rOrbit = 0.34;
        const pos = center.clone().addScaledVector(tangentA, Math.cos(ang) * rOrbit).addScaledVector(tangentB, Math.sin(ang) * rOrbit);
        const ahead = center.clone().addScaledVector(tangentA, Math.cos(ang + 0.25) * rOrbit).addScaledVector(tangentB, Math.sin(ang + 0.25) * rOrbit);
        this.planeGroup.position.copy(pos);
        this.planeGroup.up.copy(normal);
        this.planeGroup.lookAt(ahead);
        const lingerDur = f.success ? 1.15 : 1.05;
        if (f.lingerElapsed >= lingerDur) {
          f.active = false;
          this.flight = null;
          this.clearFlightArc();
          f.onComplete?.();
        }
      }
    } else {
      this.patrolAngle += dt * (isTitleScreen ? 0.35 : 0.25);
      const lat = Math.sin(this.patrolAngle * 0.7) * 32;
      const lon = this.patrolAngle * 42 % 360 - 180;
      const nextLat = Math.sin((this.patrolAngle + 0.04) * 0.7) * 32;
      const nextLon = (this.patrolAngle + 0.04) * 42 % 360 - 180;
      const pos = latLonToVec3(lat, lon, GLOBE_RADIUS + 0.42);
      const ahead = latLonToVec3(nextLat, nextLon, GLOBE_RADIUS + 0.42);
      this.planeGroup.position.copy(pos);
      this.planeGroup.up.copy(pos.clone().normalize());
      this.planeGroup.lookAt(ahead);
    }
  }
};

// src/hud.ts
var HudController = class {
  hudLayer = document.getElementById("hud-layer");
  titleOverlay = document.getElementById("title-overlay");
  gameoverOverlay = document.getElementById("gameover-overlay");
  btnStart = document.getElementById("btn-start");
  btnRestart = document.getElementById("btn-restart");
  btnDispatch = document.getElementById("btn-dispatch");
  btnMute = document.getElementById("btn-mute");
  hudCall = document.getElementById("hud-call");
  hudRescues = document.getElementById("hud-rescues");
  hudScore = document.getElementById("hud-score");
  hudStreak = document.getElementById("hud-streak");
  hudFuelText = document.getElementById("hud-fuel-text");
  hudFuelBar = document.getElementById("hud-fuel-bar");
  sosCard = document.getElementById("sos-card");
  sosCallsign = document.getElementById("sos-callsign");
  sosVessel = document.getElementById("sos-vessel");
  sosCoords = document.getElementById("sos-coords");
  sosTags = document.getElementById("sos-tags");
  rescueStamp = document.getElementById("rescue-stamp");
  readoutMode = document.getElementById("readout-mode");
  readoutCoords = document.getElementById("readout-coords");
  controlHint = document.getElementById("control-hint");
  feedbackBanner = document.getElementById("feedback-banner");
  sumRescues = document.getElementById("sum-rescues");
  sumAccuracy = document.getElementById("sum-accuracy");
  sumScore = document.getElementById("sum-score");
  sumHighscore = document.getElementById("sum-highscore");
  feedbackTimer = 0;
  constructor(callbacks) {
    this.btnStart.addEventListener("click", callbacks.onStart);
    this.btnRestart.addEventListener("click", callbacks.onRestart);
    this.btnDispatch.addEventListener("click", callbacks.onDispatch);
    this.btnMute.addEventListener("click", callbacks.onToggleMute);
    if (window.matchMedia("(pointer: coarse)").matches) {
      this.controlHint.textContent = "Drag globe to spin \u2022 Tap globe to pin \u2022 Tap Dispatch";
    }
  }
  markReady() {
    this.btnStart.disabled = false;
    this.btnStart.dataset.gate = "ready";
    this.btnStart.textContent = "START SHIFT";
  }
  setScreen(screen) {
    this.titleOverlay.classList.toggle("hidden", screen !== "title");
    this.gameoverOverlay.classList.toggle("hidden", screen !== "gameover");
    this.hudLayer.classList.toggle("active", screen === "playing");
  }
  setMuted(muted) {
    this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
  }
  updateStats(params) {
    this.hudCall.textContent = `#${params.callNumber}`;
    this.hudRescues.textContent = String(params.rescues);
    this.hudScore.textContent = String(params.score);
    this.hudStreak.textContent = `${params.streak}x`;
    const pct = Math.max(0, Math.min(100, Math.round(params.fuel)));
    this.hudFuelText.textContent = `${pct}%`;
    this.hudFuelBar.style.width = `${pct}%`;
    this.hudFuelBar.classList.toggle("low", pct <= 50 && pct > 25);
    this.hudFuelBar.classList.toggle("critical", pct <= 25);
  }
  updateMission(mission, drifting = false) {
    this.sosCallsign.textContent = `CALLSIGN ${mission.callsign}`;
    this.sosVessel.textContent = mission.vessel;
    const la = Math.round(Math.abs(mission.lat));
    const lo = Math.round(Math.abs(mission.lon));
    const ns = mission.lat >= 0 ? "N" : "S";
    const ew = mission.lon >= 0 ? "E" : "W";
    this.sosCoords.innerHTML = `<span class="lat-part">${la}\xB0 ${ns}</span>, <span class="lon-part">${lo}\xB0 ${ew}</span>`;
    const tags = [];
    if (mission.tutorialHint) {
      tags.push(`<span class="env-tag hint">${mission.tutorialHint}</span>`);
    }
    if (mission.hasFog) {
      tags.push('<span class="env-tag fog">DENSE FOG \u2014 SCAN REGION</span>');
    }
    if (mission.hasCurrent) {
      tags.push(
        drifting ? '<span class="env-tag current">OCEAN CURRENT \u2014 DRIFTING!</span>' : '<span class="env-tag current">OCEAN CURRENT ACTIVE</span>'
      );
    }
    this.sosTags.innerHTML = tags.join("");
  }
  setStamped(stamped) {
    this.rescueStamp.classList.toggle("stamped", stamped);
    this.sosCard.classList.toggle("rescued", stamped);
  }
  updateReadout(coord, isPinned, canDispatch) {
    if (!coord) {
      this.readoutMode.textContent = "Aim Cursor";
      this.readoutCoords.textContent = "--\xB0 N, --\xB0 E";
      this.readoutCoords.classList.remove("pinned");
    } else {
      this.readoutMode.textContent = isPinned ? "Pinned Target" : "Aim Cursor";
      this.readoutCoords.textContent = formatCoords(coord.lat, coord.lon);
      this.readoutCoords.classList.toggle("pinned", isPinned);
    }
    this.btnDispatch.disabled = !canDispatch;
  }
  showFeedback(message, kind, durationSec = 3.2) {
    this.feedbackBanner.textContent = message;
    this.feedbackBanner.className = `visible ${kind}`;
    this.feedbackTimer = durationSec;
  }
  clearFeedback() {
    this.feedbackBanner.className = "";
    this.feedbackTimer = 0;
  }
  showSummary(params) {
    const acc = params.attempts > 0 ? Math.round(params.rescues / params.attempts * 100) : 0;
    this.sumRescues.textContent = String(params.rescues);
    this.sumAccuracy.textContent = `${acc}%`;
    this.sumScore.textContent = String(params.score);
    this.sumHighscore.textContent = String(params.highScore);
  }
  tick(dt) {
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.feedbackBanner.classList.remove("visible");
      }
    }
  }
};

// src/shaderWarmup.ts
import * as THREE3 from "three";
async function warmupShaders({
  renderer,
  scene,
  camera,
  textures = []
}) {
  const savedState = [];
  const liveVisibleLights = /* @__PURE__ */ new Set();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE3.Light) liveVisibleLights.add(obj);
  });
  try {
    scene.traverse((obj) => {
      if (obj instanceof THREE3.Light) {
        if (obj.visible && !liveVisibleLights.has(obj)) {
          savedState.push({
            obj,
            visible: obj.visible,
            frustumCulled: obj.frustumCulled
          });
          obj.visible = false;
        }
        return;
      }
      if (obj instanceof THREE3.Camera) return;
      if (!obj.visible || obj.frustumCulled) {
        savedState.push({
          obj,
          visible: obj.visible,
          frustumCulled: obj.frustumCulled
        });
        obj.visible = true;
        obj.frustumCulled = false;
      }
    });
    for (const tex of textures) renderer.initTexture(tex);
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  } finally {
    for (const entry of savedState) {
      entry.obj.visible = entry.visible;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
  }
}

// src/main.ts
THREE4.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE4.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE4.Mesh.prototype.raycast = acceleratedRaycast;
var HIGH_SCORE_KEY = "meridian_rescue_high_score";
async function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  const renderer = new THREE4.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE4.SRGBColorSpace;
  renderer.toneMapping = THREE4.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
  });
  const scene = new THREE4.Scene();
  scene.background = new THREE4.Color(264982);
  const camera = new THREE4.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(14.8, 4.1, 2.2);
  const hemiLight = new THREE4.HemisphereLight(12314879, 1587284, 1.55);
  scene.add(hemiLight);
  const keyLight = new THREE4.DirectionalLight(16774628, 2.1);
  keyLight.position.set(14, 12, 10);
  scene.add(keyLight);
  const rimLight = new THREE4.DirectionalLight(3725557, 0.95);
  rimLight.position.set(-14, -4, -12);
  scene.add(rimLight);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.7;
  controls.minDistance = 8.4;
  controls.maxDistance = 19;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI - 0.18;
  const audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.72,
    muteStorageKey: "meridian_rescue_muted"
  });
  const globe = new GlobeWorld();
  scene.add(globe.root);
  let screen = "title";
  let paused = false;
  let score = 0;
  let highScore = await loadState(HIGH_SCORE_KEY, 0);
  if (!Number.isFinite(highScore)) highScore = 0;
  let fuel = 100;
  let callNumber = 1;
  let rescues = 0;
  let attempts = 0;
  let streak = 0;
  let bestStreak = 0;
  let mission = null;
  let missionElapsed = 0;
  let driftUpdateAccum = 0;
  let pinnedCoord = null;
  let hoverCoord = null;
  let dispatching = false;
  const hud = new HudController({
    onStart: () => {
      audio.unlock();
      audio.playSfx("click");
      audio.playBgm("bgm", { loop: true, fadeMs: 600 });
      startShift();
    },
    onRestart: () => {
      audio.unlock();
      audio.playSfx("click");
      startShift();
    },
    onDispatch: () => {
      audio.unlock();
      triggerDispatch();
    },
    onToggleMute: () => {
      audio.unlock();
      const muted = audio.toggleMute();
      hud.setMuted(muted);
      if (!muted) audio.playSfx("click");
    }
  });
  hud.setMuted(audio.isMuted());
  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.fov = w < h ? 52 : 42;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  const audioLoadPromise = audio.load({
    bgm: "assets/audio/bgm_radar.mp3",
    ping: "assets/audio/sfx_ping.wav",
    click: "assets/audio/sfx_click.wav",
    pin: "assets/audio/sfx_pin.wav",
    dispatch: "assets/audio/sfx_dispatch.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    alert: "assets/audio/sfx_alert.wav",
    fog: "assets/audio/sfx_fog.wav"
  });
  await Promise.all([
    globe.loadAssets(),
    audioLoadPromise,
    document.fonts?.ready ?? Promise.resolve()
  ]);
  await warmupShaders({
    renderer,
    scene,
    camera,
    textures: globe.texturesToWarmup
  });
  hud.markReady();
  function syncState() {
    const activeCoord = pinnedCoord ?? hoverCoord;
    if (window.game) {
      window.game.state = {
        screen,
        score,
        highScore,
        lives: Math.max(0, Math.round(fuel)),
        fuel: Math.max(0, Math.round(fuel)),
        callNumber,
        rescues,
        attempts,
        streak,
        bestStreak,
        dispatching,
        pinned: pinnedCoord ? { ...pinnedCoord } : null,
        target: mission ? { lat: mission.lat, lon: mission.lon } : null,
        player: {
          lat: activeCoord ? Math.round(activeCoord.lat) : 0,
          lon: activeCoord ? Math.round(activeCoord.lon) : 0,
          pinned: pinnedCoord !== null
        }
      };
    }
  }
  function startShift() {
    screen = "playing";
    score = 0;
    fuel = 100;
    callNumber = 1;
    rescues = 0;
    attempts = 0;
    streak = 0;
    bestStreak = 0;
    dispatching = false;
    pinnedCoord = null;
    hoverCoord = null;
    hud.setScreen("playing");
    hud.clearFeedback();
    hud.setStamped(false);
    globe.setPin(null);
    globe.setAimHighlight(null, false);
    globe.clearFlightArc();
    globe.flight = null;
    camera.position.set(12.2, 3.6, -2.4);
    controls.update();
    loadNextMission(1);
    syncState();
  }
  function loadNextMission(num) {
    callNumber = num;
    mission = createMission(num);
    missionElapsed = 0;
    driftUpdateAccum = 0;
    pinnedCoord = null;
    dispatching = false;
    globe.setPin(null);
    globe.setAimHighlight(null, false);
    globe.setupEnvironmentForMission(mission);
    hud.setStamped(false);
    hud.updateMission(mission, false);
    hud.updateStats({ callNumber, rescues, score, streak, fuel });
    hud.updateReadout(null, false, false);
    audio.playSfx("ping", { volume: 0.45, rate: 1.05 });
    syncState();
  }
  function pinCoordinate(lat, lon) {
    if (screen !== "playing" || dispatching) return;
    pinnedCoord = {
      lat: THREE4.MathUtils.clamp(lat, -85, 85),
      lon: THREE4.MathUtils.clamp(lon, -180, 180)
    };
    globe.setPin(pinnedCoord);
    globe.setAimHighlight(pinnedCoord, true);
    hud.updateReadout(pinnedCoord, true, true);
    audio.playSfx("pin");
    syncState();
  }
  function triggerDispatch() {
    if (screen !== "playing" || dispatching || !pinnedCoord || !mission) return;
    dispatching = true;
    attempts += 1;
    hud.updateReadout(pinnedCoord, true, false);
    audio.playSfx("dispatch");
    const outcome = evaluateDispatch(pinnedCoord, mission, streak);
    const hub = findNearestHub(pinnedCoord);
    globe.launchRescueFlight(
      hub,
      pinnedCoord,
      outcome.success,
      outcome.swappedNS,
      outcome.swappedEW,
      () => {
        if (outcome.success) {
          rescues += 1;
          streak += 1;
          bestStreak = Math.max(bestStreak, streak);
          score += outcome.pointsAwarded;
          fuel = Math.min(100, fuel + outcome.fuelDelta);
          if (score > highScore) {
            highScore = score;
            void saveState(HIGH_SCORE_KEY, highScore);
          }
          hud.setStamped(true);
          hud.updateStats({ callNumber, rescues, score, streak, fuel });
          hud.showFeedback(outcome.message, "success", 2.8);
          audio.playSfx("ping", { volume: 0.7 });
          audio.playSfx("stamp", { volume: 0.85 });
          navigator.vibrate?.(20);
        } else {
          streak = 0;
          fuel = Math.max(0, fuel + outcome.fuelDelta);
          hud.updateStats({ callNumber, rescues, score, streak, fuel });
          hud.showFeedback(outcome.message, "error", 3.6);
          audio.playSfx("alert", { volume: 0.85 });
          navigator.vibrate?.([30, 40, 30]);
        }
        syncState();
      },
      () => {
        dispatching = false;
        if (fuel <= 0) {
          endShift();
        } else if (outcome.success) {
          loadNextMission(callNumber + 1);
        } else {
          pinnedCoord = null;
          globe.setPin(null);
          hud.updateReadout(hoverCoord, false, false);
          syncState();
        }
      }
    );
    syncState();
  }
  function endShift() {
    screen = "gameover";
    dispatching = false;
    globe.clearEnvironment();
    globe.clearFlightArc();
    if (score > highScore) {
      highScore = score;
      void saveState(HIGH_SCORE_KEY, highScore);
    }
    hud.showSummary({ rescues, attempts, score, highScore });
    hud.setScreen("gameover");
    syncState();
  }
  const raycaster = new THREE4.Raycaster();
  const pointerNdc = new THREE4.Vector2();
  let pointerDownX = 0;
  let pointerDownY = 0;
  let pointerDownActive = false;
  function raycastGlobe(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = (clientX - rect.left) / rect.width * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(globe.globeMesh, false);
    if (hits.length === 0) return null;
    return vec3ToLatLon(hits[0].point);
  }
  canvas.addEventListener("pointerdown", (e) => {
    audio.unlock();
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    pointerDownActive = true;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (screen !== "playing" || dispatching) return;
    const hit = raycastGlobe(e.clientX, e.clientY);
    hoverCoord = hit;
    if (hit) {
      if (globe.scanFogAt(hit)) {
        audio.playSfx("fog", { volume: 0.4, minGapMs: 260 });
      }
      if (!pinnedCoord) {
        globe.setAimHighlight(hit, false);
        hud.updateReadout(hit, false, false);
      }
    } else if (!pinnedCoord) {
      globe.setAimHighlight(null, false);
      hud.updateReadout(null, false, false);
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!pointerDownActive) return;
    pointerDownActive = false;
    if (screen !== "playing" || dispatching) return;
    const dx = e.clientX - pointerDownX;
    const dy = e.clientY - pointerDownY;
    if (dx * dx + dy * dy <= 81) {
      const hit = raycastGlobe(e.clientX, e.clientY);
      if (hit) {
        globe.scanFogAt(hit);
        pinCoordinate(hit.lat, hit.lon);
      }
    }
  });
  const keysHeld = /* @__PURE__ */ new Set();
  window.addEventListener("keydown", (e) => {
    keysHeld.add(e.code);
    if (screen === "playing" && (e.code === "Space" || e.code === "Enter")) {
      e.preventDefault();
      if (pinnedCoord && !dispatching) {
        audio.unlock();
        triggerDispatch();
      }
    } else if (screen === "title" && (e.code === "Space" || e.code === "Enter")) {
      const btn = document.getElementById("btn-start");
      if (!btn.disabled) {
        e.preventDefault();
        btn.click();
      }
    }
  });
  window.addEventListener("keyup", (e) => {
    keysHeld.delete(e.code);
  });
  function applyOrbitInput(dt) {
    if (screen !== "playing") return;
    let rotYaw = 0;
    let rotPitch = 0;
    if (keysHeld.has("ArrowLeft") || keysHeld.has("KeyA")) rotYaw -= 1;
    if (keysHeld.has("ArrowRight") || keysHeld.has("KeyD")) rotYaw += 1;
    if (keysHeld.has("ArrowUp") || keysHeld.has("KeyW")) rotPitch -= 1;
    if (keysHeld.has("ArrowDown") || keysHeld.has("KeyS")) rotPitch += 1;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      if (Math.abs(pad.axes[0] ?? 0) > 0.2) rotYaw += pad.axes[0];
      if (Math.abs(pad.axes[1] ?? 0) > 0.2) rotPitch += pad.axes[1];
      if (pad.buttons[0]?.pressed && pinnedCoord && !dispatching) {
        triggerDispatch();
      }
      break;
    }
    if (rotYaw !== 0 || rotPitch !== 0) {
      const spherical = new THREE4.Spherical().setFromVector3(camera.position);
      spherical.theta -= rotYaw * dt * 1.45;
      spherical.phi = THREE4.MathUtils.clamp(spherical.phi + rotPitch * dt * 1.15, 0.22, Math.PI - 0.22);
      camera.position.setFromSpherical(spherical);
      camera.lookAt(0, 0, 0);
    }
  }
  function stepSim(dt) {
    if (paused) return;
    if (screen === "title") {
      const spherical = new THREE4.Spherical().setFromVector3(camera.position);
      spherical.theta += dt * 0.14;
      camera.position.setFromSpherical(spherical);
      camera.lookAt(0, 0, 0);
    } else if (screen === "playing") {
      applyOrbitInput(dt);
      if (mission && mission.hasCurrent && !dispatching) {
        missionElapsed += dt;
        if (missionElapsed > 8) {
          mission.lat = THREE4.MathUtils.clamp(
            mission.lat + mission.driftLatPerSec * dt,
            -75,
            75
          );
          mission.lon += mission.driftLonPerSec * dt;
          if (mission.lon > 180) mission.lon -= 360;
          if (mission.lon < -180) mission.lon += 360;
          driftUpdateAccum += dt;
          if (driftUpdateAccum >= 1.2) {
            driftUpdateAccum = 0;
            hud.updateMission(mission, true);
            globe.rebuildCurrentVisuals(mission);
          }
        }
      }
    }
    globe.update(dt, screen === "title");
    hud.tick(dt);
    syncState();
  }
  window.game = {
    state: {
      screen: "title",
      score: 0,
      highScore,
      lives: 100,
      fuel: 100,
      callNumber: 1,
      rescues: 0,
      attempts: 0,
      streak: 0,
      bestStreak: 0,
      dispatching: false,
      pinned: null,
      target: null,
      player: { lat: 0, lon: 0, pinned: false }
    },
    sim(seconds) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        stepSim(dt);
      }
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    startShift() {
      startShift();
    },
    pinCoordinate(lat, lon) {
      pinCoordinate(lat, lon);
    },
    dispatch() {
      triggerDispatch();
    }
  };
  syncState();
  const timer = new THREE4.Timer();
  function animate(time) {
    requestAnimationFrame(animate);
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);
    controls.update();
    stepSim(dt);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}
void bootstrap();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9CVkguanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9Db25zdGFudHMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvdXRpbHMvQXJyYXlCb3hVdGlsaXRpZXMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9idWlsZC9jb21wdXRlQm91bmRzVXRpbHMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9idWlsZC9zcGxpdFV0aWxzLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvYnVpbGQvc29ydFV0aWxzLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvYnVpbGQvYnVpbGRUcmVlLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9zaGFwZWNhc3QuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvdXRpbHMvUHJpbWl0aXZlUG9vbC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL3V0aWxzL0J1ZmZlclN0YWNrLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9idmhjYXN0LmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvQlZIVHJhdmVyc2FsSGVscGVyLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvR2VvbWV0cnlCVkguanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvdXRpbHMvQnVmZmVyVXRpbHMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9idWlsZC9nZW9tZXRyeVV0aWxzLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvTWVzaEJWSC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9tYXRoL09yaWVudGVkQm94LmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL21hdGgvU2VwYXJhdGluZ0F4aXNCb3VuZHMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvbWF0aC9FeHRlbmRlZFRyaWFuZ2xlLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL21hdGgvTWF0aFV0aWxpdGllcy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy91dGlscy9FeHRlbmRlZFRyaWFuZ2xlUG9vbC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2Nhc3QvY2xvc2VzdFBvaW50VG9Qb2ludC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy91dGlscy9UaHJlZVJheUludGVyc2VjdFV0aWxpdGllcy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy91dGlscy9UcmlhbmdsZVV0aWxpdGllcy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL3V0aWxzL2l0ZXJhdGlvblV0aWxzLmdlbmVyYXRlZC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2Nhc3QvcmVmaXQuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvdXRpbHMvaW50ZXJzZWN0VXRpbHMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS91dGlscy9pdGVyYXRpb25VdGlsc19pbmRpcmVjdC5nZW5lcmF0ZWQuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9jYXN0L3JheWNhc3QuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9yYXljYXN0Rmlyc3QuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9pbnRlcnNlY3RzR2VvbWV0cnkuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9jbG9zZXN0UG9pbnRUb0dlb21ldHJ5LmdlbmVyYXRlZC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2Nhc3QvcmVmaXRfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9yYXljYXN0X2luZGlyZWN0LmdlbmVyYXRlZC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2Nhc3QvcmF5Y2FzdEZpcnN0X2luZGlyZWN0LmdlbmVyYXRlZC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2Nhc3QvaW50ZXJzZWN0c0dlb21ldHJ5X2luZGlyZWN0LmdlbmVyYXRlZC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2Nhc3QvY2xvc2VzdFBvaW50VG9HZW9tZXRyeV9pbmRpcmVjdC5nZW5lcmF0ZWQuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvdXRpbHMvR2VvbWV0cnlSYXlJbnRlcnNlY3RVdGlsaXRpZXMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvdXRpbHMvRXh0ZW5zaW9uVXRpbGl0aWVzLmpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvZ2VvLnRzIiwgIi4uL3NyYy9nbG9iZS50cyIsICIuLi9zcmMvaHVkLnRzIiwgIi4uL3NyYy9zaGFkZXJXYXJtdXAudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IE9yYml0Q29udHJvbHMgfSBmcm9tICd0aHJlZS9hZGRvbnMvY29udHJvbHMvT3JiaXRDb250cm9scy5qcyc7XG5pbXBvcnQgeyBjb21wdXRlQm91bmRzVHJlZSwgZGlzcG9zZUJvdW5kc1RyZWUsIGFjY2VsZXJhdGVkUmF5Y2FzdCB9IGZyb20gJ3RocmVlLW1lc2gtYnZoJztcbmltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHtcbiAgY3JlYXRlTWlzc2lvbixcbiAgZXZhbHVhdGVEaXNwYXRjaCxcbiAgZmluZE5lYXJlc3RIdWIsXG4gIEdMT0JFX1JBRElVUyxcbiAgbGF0TG9uVG9WZWMzLFxuICB2ZWMzVG9MYXRMb24sXG59IGZyb20gJy4vZ2VvLmpzJztcbmltcG9ydCB7IEdsb2JlV29ybGQgfSBmcm9tICcuL2dsb2JlLmpzJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL2h1ZC5qcyc7XG5pbXBvcnQgeyB3YXJtdXBTaGFkZXJzIH0gZnJvbSAnLi9zaGFkZXJXYXJtdXAuanMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCwgTGF0TG9uLCBNaXNzaW9uLCBTY3JlZW5TdGF0ZSB9IGZyb20gJy4vdHlwZXMuanMnO1xuXG4vLyBFbmFibGUgQlZILWFjY2VsZXJhdGVkIHJheWNhc3RpbmcgZm9yIHNuYXBweSBnbG9iZSBwaWNraW5nXG5USFJFRS5CdWZmZXJHZW9tZXRyeS5wcm90b3R5cGUuY29tcHV0ZUJvdW5kc1RyZWUgPSBjb21wdXRlQm91bmRzVHJlZTtcblRIUkVFLkJ1ZmZlckdlb21ldHJ5LnByb3RvdHlwZS5kaXNwb3NlQm91bmRzVHJlZSA9IGRpc3Bvc2VCb3VuZHNUcmVlO1xuVEhSRUUuTWVzaC5wcm90b3R5cGUucmF5Y2FzdCA9IGFjY2VsZXJhdGVkUmF5Y2FzdDtcblxuY29uc3QgSElHSF9TQ09SRV9LRVkgPSAnbWVyaWRpYW5fcmVzY3VlX2hpZ2hfc2NvcmUnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuXG4gIC8vIDEuIFJlbmRlcmVyIHNldHVwXG4gIGNvbnN0IHJlbmRlcmVyID0gbmV3IFRIUkVFLldlYkdMUmVuZGVyZXIoe1xuICAgIGNhbnZhcyxcbiAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScsXG4gIH0pO1xuICByZW5kZXJlci5zZXRQaXhlbFJhdGlvKE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpKTtcbiAgcmVuZGVyZXIub3V0cHV0Q29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICByZW5kZXJlci50b25lTWFwcGluZyA9IFRIUkVFLkFDRVNGaWxtaWNUb25lTWFwcGluZztcbiAgcmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMTI7XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gMi4gU2NlbmUgJiBDYW1lcmFcbiAgY29uc3Qgc2NlbmUgPSBuZXcgVEhSRUUuU2NlbmUoKTtcbiAgc2NlbmUuYmFja2dyb3VuZCA9IG5ldyBUSFJFRS5Db2xvcigweDA0MGIxNik7XG5cbiAgY29uc3QgY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDQyLCB3aW5kb3cuaW5uZXJXaWR0aCAvIHdpbmRvdy5pbm5lckhlaWdodCwgMC4xLCAxMjApO1xuICAvLyBTdGFydCBmYWNpbmcgdGhlIFByaW1lIE1lcmlkaWFuICYgRXF1YXRvciB3aXRoIGZ1bGwgZ2xvYmUgY29tZm9ydGFibHkgZnJhbWVkXG4gIGNhbWVyYS5wb3NpdGlvbi5zZXQoMTQuOCwgNC4xLCAyLjIpO1xuXG4gIC8vIDMuIEJhbGFuY2VkIEF2aWF0aW9uLUF0bGFzIExpZ2h0aW5nXG4gIGNvbnN0IGhlbWlMaWdodCA9IG5ldyBUSFJFRS5IZW1pc3BoZXJlTGlnaHQoMHhiYmU4ZmYsIDB4MTgzODU0LCAxLjU1KTtcbiAgc2NlbmUuYWRkKGhlbWlMaWdodCk7XG5cbiAgY29uc3Qga2V5TGlnaHQgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweGZmZjVlNCwgMi4xKTtcbiAga2V5TGlnaHQucG9zaXRpb24uc2V0KDE0LCAxMiwgMTApO1xuICBzY2VuZS5hZGQoa2V5TGlnaHQpO1xuXG4gIGNvbnN0IHJpbUxpZ2h0ID0gbmV3IFRIUkVFLkRpcmVjdGlvbmFsTGlnaHQoMHgzOGQ4ZjUsIDAuOTUpO1xuICByaW1MaWdodC5wb3NpdGlvbi5zZXQoLTE0LCAtNCwgLTEyKTtcbiAgc2NlbmUuYWRkKHJpbUxpZ2h0KTtcblxuICAvLyA0LiBPcmJpdENvbnRyb2xzIChkcmFnIHRvIHNwaW4gZ2xvYmUsIHNtb290aCBkYW1waW5nLCBwaW5jaC93aGVlbCB6b29tKVxuICBjb25zdCBjb250cm9scyA9IG5ldyBPcmJpdENvbnRyb2xzKGNhbWVyYSwgY2FudmFzKTtcbiAgY29udHJvbHMuZW5hYmxlUGFuID0gZmFsc2U7XG4gIGNvbnRyb2xzLmVuYWJsZURhbXBpbmcgPSB0cnVlO1xuICBjb250cm9scy5kYW1waW5nRmFjdG9yID0gMC4wODtcbiAgY29udHJvbHMucm90YXRlU3BlZWQgPSAwLjY1O1xuICBjb250cm9scy56b29tU3BlZWQgPSAwLjc7XG4gIGNvbnRyb2xzLm1pbkRpc3RhbmNlID0gOC40O1xuICBjb250cm9scy5tYXhEaXN0YW5jZSA9IDE5LjA7XG4gIGNvbnRyb2xzLm1pblBvbGFyQW5nbGUgPSAwLjE4O1xuICBjb250cm9scy5tYXhQb2xhckFuZ2xlID0gTWF0aC5QSSAtIDAuMTg7XG5cbiAgLy8gNS4gQXVkaW8gTWFuYWdlclxuICBjb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgIG11dGVTdG9yYWdlS2V5OiAnbWVyaWRpYW5fcmVzY3VlX211dGVkJyxcbiAgfSk7XG5cbiAgLy8gNi4gR2xvYmUgV29ybGQgJiBIVURcbiAgY29uc3QgZ2xvYmUgPSBuZXcgR2xvYmVXb3JsZCgpO1xuICBzY2VuZS5hZGQoZ2xvYmUucm9vdCk7XG5cbiAgbGV0IHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBsZXQgcGF1c2VkID0gZmFsc2U7XG4gIGxldCBzY29yZSA9IDA7XG4gIGxldCBoaWdoU2NvcmUgPSBhd2FpdCBsb2FkU3RhdGU8bnVtYmVyPihISUdIX1NDT1JFX0tFWSwgMCk7XG4gIGlmICghTnVtYmVyLmlzRmluaXRlKGhpZ2hTY29yZSkpIGhpZ2hTY29yZSA9IDA7XG5cbiAgbGV0IGZ1ZWwgPSAxMDA7XG4gIGxldCBjYWxsTnVtYmVyID0gMTtcbiAgbGV0IHJlc2N1ZXMgPSAwO1xuICBsZXQgYXR0ZW1wdHMgPSAwO1xuICBsZXQgc3RyZWFrID0gMDtcbiAgbGV0IGJlc3RTdHJlYWsgPSAwO1xuICBsZXQgbWlzc2lvbjogTWlzc2lvbiB8IG51bGwgPSBudWxsO1xuICBsZXQgbWlzc2lvbkVsYXBzZWQgPSAwO1xuICBsZXQgZHJpZnRVcGRhdGVBY2N1bSA9IDA7XG4gIGxldCBwaW5uZWRDb29yZDogTGF0TG9uIHwgbnVsbCA9IG51bGw7XG4gIGxldCBob3ZlckNvb3JkOiBMYXRMb24gfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3BhdGNoaW5nID0gZmFsc2U7XG5cbiAgY29uc3QgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoe1xuICAgIG9uU3RhcnQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9jaygpO1xuICAgICAgYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICBzdGFydFNoaWZ0KCk7XG4gICAgfSxcbiAgICBvblJlc3RhcnQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9jaygpO1xuICAgICAgYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHN0YXJ0U2hpZnQoKTtcbiAgICB9LFxuICAgIG9uRGlzcGF0Y2g6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9jaygpO1xuICAgICAgdHJpZ2dlckRpc3BhdGNoKCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9jaygpO1xuICAgICAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICBodWQuc2V0TXV0ZWQobXV0ZWQpO1xuICAgICAgaWYgKCFtdXRlZCkgYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICB9LFxuICB9KTtcbiAgaHVkLnNldE11dGVkKGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgLy8gNy4gUmVzaXplIEhhbmRsZXJcbiAgZnVuY3Rpb24gaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIGNhbWVyYS5hc3BlY3QgPSB3IC8gaDtcbiAgICAvLyBTbGlnaHRseSB3aWRlbiBGT1Ygb24gbmFycm93IHBvcnRyYWl0IHZpZXdwb3J0cyBzbyB0aGUgZ2xvYmUgc3RheXMgY29tZm9ydGFibHkgZnJhbWVkXG4gICAgY2FtZXJhLmZvdiA9IHcgPCBoID8gNTIgOiA0MjtcbiAgICBjYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHJlbmRlcmVyLnNldFNpemUodywgaCwgZmFsc2UpO1xuICB9XG4gIGhhbmRsZVJlc2l6ZSgpO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgaGFuZGxlUmVzaXplKTtcblxuICAvLyA4LiBMb2FkIEFzc2V0cyArIEF1ZGlvICsgRm9udHMgKyBXYXJtdXAgU2hhZGVyc1xuICBjb25zdCBhdWRpb0xvYWRQcm9taXNlID0gYXVkaW8ubG9hZCh7XG4gICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9yYWRhci5tcDMnLFxuICAgIHBpbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3Bpbmcud2F2JyxcbiAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICBwaW46ICdhc3NldHMvYXVkaW8vc2Z4X3Bpbi53YXYnLFxuICAgIGRpc3BhdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXNwYXRjaC53YXYnLFxuICAgIHN0YW1wOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdGFtcC53YXYnLFxuICAgIGFsZXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGVydC53YXYnLFxuICAgIGZvZzogJ2Fzc2V0cy9hdWRpby9zZnhfZm9nLndhdicsXG4gIH0pO1xuXG4gIGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICBnbG9iZS5sb2FkQXNzZXRzKCksXG4gICAgYXVkaW9Mb2FkUHJvbWlzZSxcbiAgICBkb2N1bWVudC5mb250cz8ucmVhZHkgPz8gUHJvbWlzZS5yZXNvbHZlKCksXG4gIF0pO1xuXG4gIGF3YWl0IHdhcm11cFNoYWRlcnMoe1xuICAgIHJlbmRlcmVyLFxuICAgIHNjZW5lLFxuICAgIGNhbWVyYSxcbiAgICB0ZXh0dXJlczogZ2xvYmUudGV4dHVyZXNUb1dhcm11cCxcbiAgfSk7XG5cbiAgaHVkLm1hcmtSZWFkeSgpO1xuXG4gIC8vIDkuIEdhbWUgRmxvdyBGdW5jdGlvbnNcbiAgZnVuY3Rpb24gc3luY1N0YXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZUNvb3JkID0gcGlubmVkQ29vcmQgPz8gaG92ZXJDb29yZDtcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgICBzY3JlZW4sXG4gICAgICAgIHNjb3JlLFxuICAgICAgICBoaWdoU2NvcmUsXG4gICAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKGZ1ZWwpKSxcbiAgICAgICAgZnVlbDogTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChmdWVsKSksXG4gICAgICAgIGNhbGxOdW1iZXIsXG4gICAgICAgIHJlc2N1ZXMsXG4gICAgICAgIGF0dGVtcHRzLFxuICAgICAgICBzdHJlYWssXG4gICAgICAgIGJlc3RTdHJlYWssXG4gICAgICAgIGRpc3BhdGNoaW5nLFxuICAgICAgICBwaW5uZWQ6IHBpbm5lZENvb3JkID8geyAuLi5waW5uZWRDb29yZCB9IDogbnVsbCxcbiAgICAgICAgdGFyZ2V0OiBtaXNzaW9uID8geyBsYXQ6IG1pc3Npb24ubGF0LCBsb246IG1pc3Npb24ubG9uIH0gOiBudWxsLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICBsYXQ6IGFjdGl2ZUNvb3JkID8gTWF0aC5yb3VuZChhY3RpdmVDb29yZC5sYXQpIDogMCxcbiAgICAgICAgICBsb246IGFjdGl2ZUNvb3JkID8gTWF0aC5yb3VuZChhY3RpdmVDb29yZC5sb24pIDogMCxcbiAgICAgICAgICBwaW5uZWQ6IHBpbm5lZENvb3JkICE9PSBudWxsLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydFNoaWZ0KCk6IHZvaWQge1xuICAgIHNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICBzY29yZSA9IDA7XG4gICAgZnVlbCA9IDEwMDtcbiAgICBjYWxsTnVtYmVyID0gMTtcbiAgICByZXNjdWVzID0gMDtcbiAgICBhdHRlbXB0cyA9IDA7XG4gICAgc3RyZWFrID0gMDtcbiAgICBiZXN0U3RyZWFrID0gMDtcbiAgICBkaXNwYXRjaGluZyA9IGZhbHNlO1xuICAgIHBpbm5lZENvb3JkID0gbnVsbDtcbiAgICBob3ZlckNvb3JkID0gbnVsbDtcblxuICAgIGh1ZC5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcbiAgICBodWQuY2xlYXJGZWVkYmFjaygpO1xuICAgIGh1ZC5zZXRTdGFtcGVkKGZhbHNlKTtcbiAgICBnbG9iZS5zZXRQaW4obnVsbCk7XG4gICAgZ2xvYmUuc2V0QWltSGlnaGxpZ2h0KG51bGwsIGZhbHNlKTtcbiAgICBnbG9iZS5jbGVhckZsaWdodEFyYygpO1xuICAgIGdsb2JlLmZsaWdodCA9IG51bGw7XG5cbiAgICAvLyBGcmFtZSBjYW1lcmEgZ2VudGx5IHRvd2FyZCBQcmltZSBNZXJpZGlhbiAvIEVxdWF0b3IgZm9yIENhbGwgMVxuICAgIGNhbWVyYS5wb3NpdGlvbi5zZXQoMTIuMiwgMy42LCAtMi40KTtcbiAgICBjb250cm9scy51cGRhdGUoKTtcblxuICAgIGxvYWROZXh0TWlzc2lvbigxKTtcbiAgICBzeW5jU3RhdGUoKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGxvYWROZXh0TWlzc2lvbihudW06IG51bWJlcik6IHZvaWQge1xuICAgIGNhbGxOdW1iZXIgPSBudW07XG4gICAgbWlzc2lvbiA9IGNyZWF0ZU1pc3Npb24obnVtKTtcbiAgICBtaXNzaW9uRWxhcHNlZCA9IDA7XG4gICAgZHJpZnRVcGRhdGVBY2N1bSA9IDA7XG4gICAgcGlubmVkQ29vcmQgPSBudWxsO1xuICAgIGRpc3BhdGNoaW5nID0gZmFsc2U7XG5cbiAgICBnbG9iZS5zZXRQaW4obnVsbCk7XG4gICAgZ2xvYmUuc2V0QWltSGlnaGxpZ2h0KG51bGwsIGZhbHNlKTtcbiAgICBnbG9iZS5zZXR1cEVudmlyb25tZW50Rm9yTWlzc2lvbihtaXNzaW9uKTtcblxuICAgIGh1ZC5zZXRTdGFtcGVkKGZhbHNlKTtcbiAgICBodWQudXBkYXRlTWlzc2lvbihtaXNzaW9uLCBmYWxzZSk7XG4gICAgaHVkLnVwZGF0ZVN0YXRzKHsgY2FsbE51bWJlciwgcmVzY3Vlcywgc2NvcmUsIHN0cmVhaywgZnVlbCB9KTtcbiAgICBodWQudXBkYXRlUmVhZG91dChudWxsLCBmYWxzZSwgZmFsc2UpO1xuICAgIGF1ZGlvLnBsYXlTZngoJ3BpbmcnLCB7IHZvbHVtZTogMC40NSwgcmF0ZTogMS4wNSB9KTtcbiAgICBzeW5jU3RhdGUoKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBpbkNvb3JkaW5hdGUobGF0OiBudW1iZXIsIGxvbjogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IGRpc3BhdGNoaW5nKSByZXR1cm47XG4gICAgcGlubmVkQ29vcmQgPSB7XG4gICAgICBsYXQ6IFRIUkVFLk1hdGhVdGlscy5jbGFtcChsYXQsIC04NSwgODUpLFxuICAgICAgbG9uOiBUSFJFRS5NYXRoVXRpbHMuY2xhbXAobG9uLCAtMTgwLCAxODApLFxuICAgIH07XG4gICAgZ2xvYmUuc2V0UGluKHBpbm5lZENvb3JkKTtcbiAgICBnbG9iZS5zZXRBaW1IaWdobGlnaHQocGlubmVkQ29vcmQsIHRydWUpO1xuICAgIGh1ZC51cGRhdGVSZWFkb3V0KHBpbm5lZENvb3JkLCB0cnVlLCB0cnVlKTtcbiAgICBhdWRpby5wbGF5U2Z4KCdwaW4nKTtcbiAgICBzeW5jU3RhdGUoKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHRyaWdnZXJEaXNwYXRjaCgpOiB2b2lkIHtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycgfHwgZGlzcGF0Y2hpbmcgfHwgIXBpbm5lZENvb3JkIHx8ICFtaXNzaW9uKSByZXR1cm47XG5cbiAgICBkaXNwYXRjaGluZyA9IHRydWU7XG4gICAgYXR0ZW1wdHMgKz0gMTtcbiAgICBodWQudXBkYXRlUmVhZG91dChwaW5uZWRDb29yZCwgdHJ1ZSwgZmFsc2UpO1xuICAgIGF1ZGlvLnBsYXlTZngoJ2Rpc3BhdGNoJyk7XG5cbiAgICBjb25zdCBvdXRjb21lID0gZXZhbHVhdGVEaXNwYXRjaChwaW5uZWRDb29yZCwgbWlzc2lvbiwgc3RyZWFrKTtcbiAgICBjb25zdCBodWIgPSBmaW5kTmVhcmVzdEh1YihwaW5uZWRDb29yZCk7XG5cbiAgICBnbG9iZS5sYXVuY2hSZXNjdWVGbGlnaHQoXG4gICAgICBodWIsXG4gICAgICBwaW5uZWRDb29yZCxcbiAgICAgIG91dGNvbWUuc3VjY2VzcyxcbiAgICAgIG91dGNvbWUuc3dhcHBlZE5TLFxuICAgICAgb3V0Y29tZS5zd2FwcGVkRVcsXG4gICAgICAoKSA9PiB7XG4gICAgICAgIC8vIE9uIEFpcmNyYWZ0IEFycml2YWwgYXQgUGlubmVkIENvb3JkaW5hdGVcbiAgICAgICAgaWYgKG91dGNvbWUuc3VjY2Vzcykge1xuICAgICAgICAgIHJlc2N1ZXMgKz0gMTtcbiAgICAgICAgICBzdHJlYWsgKz0gMTtcbiAgICAgICAgICBiZXN0U3RyZWFrID0gTWF0aC5tYXgoYmVzdFN0cmVhaywgc3RyZWFrKTtcbiAgICAgICAgICBzY29yZSArPSBvdXRjb21lLnBvaW50c0F3YXJkZWQ7XG4gICAgICAgICAgZnVlbCA9IE1hdGgubWluKDEwMCwgZnVlbCArIG91dGNvbWUuZnVlbERlbHRhKTtcbiAgICAgICAgICBpZiAoc2NvcmUgPiBoaWdoU2NvcmUpIHtcbiAgICAgICAgICAgIGhpZ2hTY29yZSA9IHNjb3JlO1xuICAgICAgICAgICAgdm9pZCBzYXZlU3RhdGUoSElHSF9TQ09SRV9LRVksIGhpZ2hTY29yZSk7XG4gICAgICAgICAgfVxuICAgICAgICAgIGh1ZC5zZXRTdGFtcGVkKHRydWUpO1xuICAgICAgICAgIGh1ZC51cGRhdGVTdGF0cyh7IGNhbGxOdW1iZXIsIHJlc2N1ZXMsIHNjb3JlLCBzdHJlYWssIGZ1ZWwgfSk7XG4gICAgICAgICAgaHVkLnNob3dGZWVkYmFjayhvdXRjb21lLm1lc3NhZ2UsICdzdWNjZXNzJywgMi44KTtcbiAgICAgICAgICBhdWRpby5wbGF5U2Z4KCdwaW5nJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICAgICAgICBhdWRpby5wbGF5U2Z4KCdzdGFtcCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMjApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN0cmVhayA9IDA7XG4gICAgICAgICAgZnVlbCA9IE1hdGgubWF4KDAsIGZ1ZWwgKyBvdXRjb21lLmZ1ZWxEZWx0YSk7XG4gICAgICAgICAgaHVkLnVwZGF0ZVN0YXRzKHsgY2FsbE51bWJlciwgcmVzY3Vlcywgc2NvcmUsIHN0cmVhaywgZnVlbCB9KTtcbiAgICAgICAgICBodWQuc2hvd0ZlZWRiYWNrKG91dGNvbWUubWVzc2FnZSwgJ2Vycm9yJywgMy42KTtcbiAgICAgICAgICBhdWRpby5wbGF5U2Z4KCdhbGVydCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzMwLCA0MCwgMzBdKTtcbiAgICAgICAgfVxuICAgICAgICBzeW5jU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICAoKSA9PiB7XG4gICAgICAgIC8vIE9uIEZsaWdodCBDb21wbGV0ZVxuICAgICAgICBkaXNwYXRjaGluZyA9IGZhbHNlO1xuICAgICAgICBpZiAoZnVlbCA8PSAwKSB7XG4gICAgICAgICAgZW5kU2hpZnQoKTtcbiAgICAgICAgfSBlbHNlIGlmIChvdXRjb21lLnN1Y2Nlc3MpIHtcbiAgICAgICAgICBsb2FkTmV4dE1pc3Npb24oY2FsbE51bWJlciArIDEpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIExldCBwbGF5ZXIgcmUtcGluIHRoZSBzYW1lIGRpc3RyZXNzIGNhbGwgY2xlYW5seVxuICAgICAgICAgIHBpbm5lZENvb3JkID0gbnVsbDtcbiAgICAgICAgICBnbG9iZS5zZXRQaW4obnVsbCk7XG4gICAgICAgICAgaHVkLnVwZGF0ZVJlYWRvdXQoaG92ZXJDb29yZCwgZmFsc2UsIGZhbHNlKTtcbiAgICAgICAgICBzeW5jU3RhdGUoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICk7XG4gICAgc3luY1N0YXRlKCk7XG4gIH1cblxuICBmdW5jdGlvbiBlbmRTaGlmdCgpOiB2b2lkIHtcbiAgICBzY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIGRpc3BhdGNoaW5nID0gZmFsc2U7XG4gICAgZ2xvYmUuY2xlYXJFbnZpcm9ubWVudCgpO1xuICAgIGdsb2JlLmNsZWFyRmxpZ2h0QXJjKCk7XG4gICAgaWYgKHNjb3JlID4gaGlnaFNjb3JlKSB7XG4gICAgICBoaWdoU2NvcmUgPSBzY29yZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKEhJR0hfU0NPUkVfS0VZLCBoaWdoU2NvcmUpO1xuICAgIH1cbiAgICBodWQuc2hvd1N1bW1hcnkoeyByZXNjdWVzLCBhdHRlbXB0cywgc2NvcmUsIGhpZ2hTY29yZSB9KTtcbiAgICBodWQuc2V0U2NyZWVuKCdnYW1lb3ZlcicpO1xuICAgIHN5bmNTdGF0ZSgpO1xuICB9XG5cbiAgLy8gMTAuIFBvaW50ZXIgLyBSYXljYXN0IFBpY2tpbmcgKERpc3Rpbmd1aXNoIERyYWcgZnJvbSBUYXAvQ2xpY2spXG4gIGNvbnN0IHJheWNhc3RlciA9IG5ldyBUSFJFRS5SYXljYXN0ZXIoKTtcbiAgY29uc3QgcG9pbnRlck5kYyA9IG5ldyBUSFJFRS5WZWN0b3IyKCk7XG4gIGxldCBwb2ludGVyRG93blggPSAwO1xuICBsZXQgcG9pbnRlckRvd25ZID0gMDtcbiAgbGV0IHBvaW50ZXJEb3duQWN0aXZlID0gZmFsc2U7XG5cbiAgZnVuY3Rpb24gcmF5Y2FzdEdsb2JlKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogTGF0TG9uIHwgbnVsbCB7XG4gICAgY29uc3QgcmVjdCA9IGNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBwb2ludGVyTmRjLnggPSAoKGNsaWVudFggLSByZWN0LmxlZnQpIC8gcmVjdC53aWR0aCkgKiAyIC0gMTtcbiAgICBwb2ludGVyTmRjLnkgPSAtKChjbGllbnRZIC0gcmVjdC50b3ApIC8gcmVjdC5oZWlnaHQpICogMiArIDE7XG4gICAgcmF5Y2FzdGVyLnNldEZyb21DYW1lcmEocG9pbnRlck5kYywgY2FtZXJhKTtcbiAgICBjb25zdCBoaXRzID0gcmF5Y2FzdGVyLmludGVyc2VjdE9iamVjdChnbG9iZS5nbG9iZU1lc2gsIGZhbHNlKTtcbiAgICBpZiAoaGl0cy5sZW5ndGggPT09IDApIHJldHVybiBudWxsO1xuICAgIHJldHVybiB2ZWMzVG9MYXRMb24oaGl0c1swXS5wb2ludCk7XG4gIH1cblxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgIGF1ZGlvLnVubG9jaygpO1xuICAgIHBvaW50ZXJEb3duWCA9IGUuY2xpZW50WDtcbiAgICBwb2ludGVyRG93blkgPSBlLmNsaWVudFk7XG4gICAgcG9pbnRlckRvd25BY3RpdmUgPSB0cnVlO1xuICB9KTtcblxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgIGlmIChzY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBkaXNwYXRjaGluZykgcmV0dXJuO1xuICAgIGNvbnN0IGhpdCA9IHJheWNhc3RHbG9iZShlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgaG92ZXJDb29yZCA9IGhpdDtcbiAgICBpZiAoaGl0KSB7XG4gICAgICBpZiAoZ2xvYmUuc2NhbkZvZ0F0KGhpdCkpIHtcbiAgICAgICAgYXVkaW8ucGxheVNmeCgnZm9nJywgeyB2b2x1bWU6IDAuNCwgbWluR2FwTXM6IDI2MCB9KTtcbiAgICAgIH1cbiAgICAgIGlmICghcGlubmVkQ29vcmQpIHtcbiAgICAgICAgZ2xvYmUuc2V0QWltSGlnaGxpZ2h0KGhpdCwgZmFsc2UpO1xuICAgICAgICBodWQudXBkYXRlUmVhZG91dChoaXQsIGZhbHNlLCBmYWxzZSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICghcGlubmVkQ29vcmQpIHtcbiAgICAgIGdsb2JlLnNldEFpbUhpZ2hsaWdodChudWxsLCBmYWxzZSk7XG4gICAgICBodWQudXBkYXRlUmVhZG91dChudWxsLCBmYWxzZSwgZmFsc2UpO1xuICAgIH1cbiAgfSk7XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIChlKSA9PiB7XG4gICAgaWYgKCFwb2ludGVyRG93bkFjdGl2ZSkgcmV0dXJuO1xuICAgIHBvaW50ZXJEb3duQWN0aXZlID0gZmFsc2U7XG4gICAgaWYgKHNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IGRpc3BhdGNoaW5nKSByZXR1cm47XG5cbiAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIHBvaW50ZXJEb3duWDtcbiAgICBjb25zdCBkeSA9IGUuY2xpZW50WSAtIHBvaW50ZXJEb3duWTtcbiAgICAvLyBPbmx5IHRyZWF0IGFzIGEgcGluIHRhcC9jbGljayBpZiBwb2ludGVyIGJhcmVseSBtb3ZlZCAoPCA5cHgpXG4gICAgaWYgKGR4ICogZHggKyBkeSAqIGR5IDw9IDgxKSB7XG4gICAgICBjb25zdCBoaXQgPSByYXljYXN0R2xvYmUoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKGhpdCkge1xuICAgICAgICBnbG9iZS5zY2FuRm9nQXQoaGl0KTtcbiAgICAgICAgcGluQ29vcmRpbmF0ZShoaXQubGF0LCBoaXQubG9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH0pO1xuXG4gIC8vIDExLiBLZXlib2FyZCAmIEhhcmR3YXJlIEdhbWVwYWQgU3VwcG9ydFxuICBjb25zdCBrZXlzSGVsZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAga2V5c0hlbGQuYWRkKGUuY29kZSk7XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgaWYgKHBpbm5lZENvb3JkICYmICFkaXNwYXRjaGluZykge1xuICAgICAgICBhdWRpby51bmxvY2soKTtcbiAgICAgICAgdHJpZ2dlckRpc3BhdGNoKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChzY3JlZW4gPT09ICd0aXRsZScgJiYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgICBpZiAoIWJ0bi5kaXNhYmxlZCkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGJ0bi5jbGljaygpO1xuICAgICAgfVxuICAgIH1cbiAgfSk7XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAga2V5c0hlbGQuZGVsZXRlKGUuY29kZSk7XG4gIH0pO1xuXG4gIGZ1bmN0aW9uIGFwcGx5T3JiaXRJbnB1dChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgbGV0IHJvdFlhdyA9IDA7XG4gICAgbGV0IHJvdFBpdGNoID0gMDtcbiAgICBpZiAoa2V5c0hlbGQuaGFzKCdBcnJvd0xlZnQnKSB8fCBrZXlzSGVsZC5oYXMoJ0tleUEnKSkgcm90WWF3IC09IDE7XG4gICAgaWYgKGtleXNIZWxkLmhhcygnQXJyb3dSaWdodCcpIHx8IGtleXNIZWxkLmhhcygnS2V5RCcpKSByb3RZYXcgKz0gMTtcbiAgICBpZiAoa2V5c0hlbGQuaGFzKCdBcnJvd1VwJykgfHwga2V5c0hlbGQuaGFzKCdLZXlXJykpIHJvdFBpdGNoIC09IDE7XG4gICAgaWYgKGtleXNIZWxkLmhhcygnQXJyb3dEb3duJykgfHwga2V5c0hlbGQuaGFzKCdLZXlTJykpIHJvdFBpdGNoICs9IDE7XG5cbiAgICAvLyBIYXJkd2FyZSBnYW1lcGFkIGxlZnQgc3RpY2tcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICBmb3IgKGNvbnN0IHBhZCBvZiBwYWRzKSB7XG4gICAgICBpZiAoIXBhZCkgY29udGludWU7XG4gICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMF0gPz8gMCkgPiAwLjIpIHJvdFlhdyArPSBwYWQuYXhlc1swXTtcbiAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1sxXSA/PyAwKSA+IDAuMikgcm90UGl0Y2ggKz0gcGFkLmF4ZXNbMV07XG4gICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgJiYgcGlubmVkQ29vcmQgJiYgIWRpc3BhdGNoaW5nKSB7XG4gICAgICAgIHRyaWdnZXJEaXNwYXRjaCgpO1xuICAgICAgfVxuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgaWYgKHJvdFlhdyAhPT0gMCB8fCByb3RQaXRjaCAhPT0gMCkge1xuICAgICAgY29uc3Qgc3BoZXJpY2FsID0gbmV3IFRIUkVFLlNwaGVyaWNhbCgpLnNldEZyb21WZWN0b3IzKGNhbWVyYS5wb3NpdGlvbik7XG4gICAgICBzcGhlcmljYWwudGhldGEgLT0gcm90WWF3ICogZHQgKiAxLjQ1O1xuICAgICAgc3BoZXJpY2FsLnBoaSA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChzcGhlcmljYWwucGhpICsgcm90UGl0Y2ggKiBkdCAqIDEuMTUsIDAuMjIsIE1hdGguUEkgLSAwLjIyKTtcbiAgICAgIGNhbWVyYS5wb3NpdGlvbi5zZXRGcm9tU3BoZXJpY2FsKHNwaGVyaWNhbCk7XG4gICAgICBjYW1lcmEubG9va0F0KDAsIDAsIDApO1xuICAgIH1cbiAgfVxuXG4gIC8vIDEyLiBGaXhlZC1zdGVwIHNpbXVsYXRpb24gdXBkYXRlIChhbHNvIGRyaXZlcyB3aW5kb3cuZ2FtZS5zaW0pXG4gIGZ1bmN0aW9uIHN0ZXBTaW0oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChwYXVzZWQpIHJldHVybjtcblxuICAgIGlmIChzY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIC8vIEdlbnRsZSBjaW5lbWF0aWMgZ2xvYmUgb3JiaXQgb24gdGl0bGUgc2NyZWVuXG4gICAgICBjb25zdCBzcGhlcmljYWwgPSBuZXcgVEhSRUUuU3BoZXJpY2FsKCkuc2V0RnJvbVZlY3RvcjMoY2FtZXJhLnBvc2l0aW9uKTtcbiAgICAgIHNwaGVyaWNhbC50aGV0YSArPSBkdCAqIDAuMTQ7XG4gICAgICBjYW1lcmEucG9zaXRpb24uc2V0RnJvbVNwaGVyaWNhbChzcGhlcmljYWwpO1xuICAgICAgY2FtZXJhLmxvb2tBdCgwLCAwLCAwKTtcbiAgICB9IGVsc2UgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBhcHBseU9yYml0SW5wdXQoZHQpO1xuXG4gICAgICAvLyBTaGlmdGluZyBvY2VhbiBjdXJyZW50cyBkcmlmdCBtYXJpdGltZSB0YXJnZXQgZ2VudGx5IGFmdGVyIDhzIGdyYWNlIHBlcmlvZFxuICAgICAgaWYgKG1pc3Npb24gJiYgbWlzc2lvbi5oYXNDdXJyZW50ICYmICFkaXNwYXRjaGluZykge1xuICAgICAgICBtaXNzaW9uRWxhcHNlZCArPSBkdDtcbiAgICAgICAgaWYgKG1pc3Npb25FbGFwc2VkID4gOC4wKSB7XG4gICAgICAgICAgbWlzc2lvbi5sYXQgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoXG4gICAgICAgICAgICBtaXNzaW9uLmxhdCArIG1pc3Npb24uZHJpZnRMYXRQZXJTZWMgKiBkdCxcbiAgICAgICAgICAgIC03NSxcbiAgICAgICAgICAgIDc1XG4gICAgICAgICAgKTtcbiAgICAgICAgICBtaXNzaW9uLmxvbiArPSBtaXNzaW9uLmRyaWZ0TG9uUGVyU2VjICogZHQ7XG4gICAgICAgICAgaWYgKG1pc3Npb24ubG9uID4gMTgwKSBtaXNzaW9uLmxvbiAtPSAzNjA7XG4gICAgICAgICAgaWYgKG1pc3Npb24ubG9uIDwgLTE4MCkgbWlzc2lvbi5sb24gKz0gMzYwO1xuXG4gICAgICAgICAgZHJpZnRVcGRhdGVBY2N1bSArPSBkdDtcbiAgICAgICAgICBpZiAoZHJpZnRVcGRhdGVBY2N1bSA+PSAxLjIpIHtcbiAgICAgICAgICAgIGRyaWZ0VXBkYXRlQWNjdW0gPSAwO1xuICAgICAgICAgICAgaHVkLnVwZGF0ZU1pc3Npb24obWlzc2lvbiwgdHJ1ZSk7XG4gICAgICAgICAgICBnbG9iZS5yZWJ1aWxkQ3VycmVudFZpc3VhbHMobWlzc2lvbik7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgZ2xvYmUudXBkYXRlKGR0LCBzY3JlZW4gPT09ICd0aXRsZScpO1xuICAgIGh1ZC50aWNrKGR0KTtcbiAgICBzeW5jU3RhdGUoKTtcbiAgfVxuXG4gIC8vIDEzLiBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgaGlnaFNjb3JlLFxuICAgICAgbGl2ZXM6IDEwMCxcbiAgICAgIGZ1ZWw6IDEwMCxcbiAgICAgIGNhbGxOdW1iZXI6IDEsXG4gICAgICByZXNjdWVzOiAwLFxuICAgICAgYXR0ZW1wdHM6IDAsXG4gICAgICBzdHJlYWs6IDAsXG4gICAgICBiZXN0U3RyZWFrOiAwLFxuICAgICAgZGlzcGF0Y2hpbmc6IGZhbHNlLFxuICAgICAgcGlubmVkOiBudWxsLFxuICAgICAgdGFyZ2V0OiBudWxsLFxuICAgICAgcGxheWVyOiB7IGxhdDogMCwgbG9uOiAwLCBwaW5uZWQ6IGZhbHNlIH0sXG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzdGVwU2ltKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgcGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgc3RhcnRTaGlmdCgpIHtcbiAgICAgIHN0YXJ0U2hpZnQoKTtcbiAgICB9LFxuICAgIHBpbkNvb3JkaW5hdGUobGF0OiBudW1iZXIsIGxvbjogbnVtYmVyKSB7XG4gICAgICBwaW5Db29yZGluYXRlKGxhdCwgbG9uKTtcbiAgICB9LFxuICAgIGRpc3BhdGNoKCkge1xuICAgICAgdHJpZ2dlckRpc3BhdGNoKCk7XG4gICAgfSxcbiAgfTtcbiAgc3luY1N0YXRlKCk7XG5cbiAgLy8gMTQuIE1haW4gUmVuZGVyIExvb3AgdXNpbmcgVEhSRUUuVGltZXJcbiAgY29uc3QgdGltZXIgPSBuZXcgVEhSRUUuVGltZXIoKTtcbiAgZnVuY3Rpb24gYW5pbWF0ZSh0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoYW5pbWF0ZSk7XG4gICAgdGltZXIudXBkYXRlKHRpbWUpO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4odGltZXIuZ2V0RGVsdGEoKSwgMC4wNSk7XG4gICAgY29udHJvbHMudXBkYXRlKCk7XG4gICAgc3RlcFNpbShkdCk7XG4gICAgcmVuZGVyZXIucmVuZGVyKHNjZW5lLCBjYW1lcmEpO1xuICB9XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShhbmltYXRlKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKiogQGltcG9ydCB7IE1hdHJpeDQgfSBmcm9tICd0aHJlZScgKi9cbmltcG9ydCB7IEJveDMgfSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBCWVRFU19QRVJfTk9ERSwgVUlOVDMyX1BFUl9OT0RFLCBERUZBVUxUX09QVElPTlMsIEZMT0FUMzJfRVBTSUxPTiB9IGZyb20gJy4vQ29uc3RhbnRzLmpzJztcbmltcG9ydCB7IGFycmF5VG9Cb3ggfSBmcm9tICcuLi91dGlscy9BcnJheUJveFV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBJU19MRUFGLCBMRUZUX05PREUsIFJJR0hUX05PREUsIENPVU5ULCBPRkZTRVQgfSBmcm9tICcuL3V0aWxzL25vZGVCdWZmZXJVdGlscy5qcyc7XG5pbXBvcnQgeyBidWlsZFBhY2tlZFRyZWUgfSBmcm9tICcuL2J1aWxkL2J1aWxkVHJlZS5qcyc7XG5pbXBvcnQgeyBzaGFwZWNhc3QgYXMgc2hhcGVjYXN0RnVuYyB9IGZyb20gJy4vY2FzdC9zaGFwZWNhc3QuanMnO1xuaW1wb3J0IHsgYnZoY2FzdCB9IGZyb20gJy4vY2FzdC9idmhjYXN0LmpzJztcbmltcG9ydCB7IEJWSFRyYXZlcnNhbEhlbHBlciB9IGZyb20gJy4vQlZIVHJhdmVyc2FsSGVscGVyLmpzJztcblxuY29uc3QgX3RlbXBCb3ggPSAvKiBAX19QVVJFX18gKi8gbmV3IEJveDMoKTtcbmNvbnN0IF90ZW1wQnVmZmVyID0gLyogQF9fUFVSRV9fICovIG5ldyBGbG9hdDMyQXJyYXkoIDYgKTtcblxuLyoqXG4gKiBAY2FsbGJhY2sgQm91bmRzVHJhdmVyc2VPcmRlckNhbGxiYWNrXG4gKiBAcGFyYW0ge0JveDN9IGJveFxuICogQHJldHVybnMge251bWJlcn1cbiAqL1xuXG4vKipcbiAqIEBjYWxsYmFjayBJbnRlcnNlY3RzQm91bmRzQ2FsbGJhY2tcbiAqIEBwYXJhbSB7Qm94M30gYm94XG4gKiBAcGFyYW0ge2Jvb2xlYW59IGlzTGVhZlxuICogQHBhcmFtIHtudW1iZXJ8dW5kZWZpbmVkfSBzY29yZVxuICogQHBhcmFtIHtudW1iZXJ9IGRlcHRoXG4gKiBAcGFyYW0ge251bWJlcn0gbm9kZUluZGV4XG4gKiBAcmV0dXJucyB7bnVtYmVyfVxuICovXG5cbi8qKlxuICogQGNhbGxiYWNrIEludGVyc2VjdHNSYW5nZUNhbGxiYWNrXG4gKiBAcGFyYW0ge251bWJlcn0gb2Zmc2V0XG4gKiBAcGFyYW0ge251bWJlcn0gY291bnRcbiAqIEBwYXJhbSB7Ym9vbGVhbn0gY29udGFpbmVkXG4gKiBAcGFyYW0ge251bWJlcn0gZGVwdGhcbiAqIEBwYXJhbSB7bnVtYmVyfSBub2RlSW5kZXhcbiAqIEBwYXJhbSB7Qm94M30gYm94XG4gKiBAcmV0dXJucyB7Ym9vbGVhbn1cbiAqL1xuXG4vKipcbiAqIEBjYWxsYmFjayBJbnRlcnNlY3RzUmFuZ2VzQ2FsbGJhY2tcbiAqIEBwYXJhbSB7bnVtYmVyfSBvZmZzZXQxXG4gKiBAcGFyYW0ge251bWJlcn0gY291bnQxXG4gKiBAcGFyYW0ge251bWJlcn0gb2Zmc2V0MlxuICogQHBhcmFtIHtudW1iZXJ9IGNvdW50MlxuICogQHBhcmFtIHtudW1iZXJ9IGRlcHRoMVxuICogQHBhcmFtIHtudW1iZXJ9IG5vZGVJbmRleDFcbiAqIEBwYXJhbSB7bnVtYmVyfSBkZXB0aDJcbiAqIEBwYXJhbSB7bnVtYmVyfSBub2RlSW5kZXgyXG4gKiBAcmV0dXJucyB7Ym9vbGVhbn1cbiAqL1xuXG4vKipcbiAqIEFic3RyYWN0IGJhc2UgY2xhc3MgZm9yIEJWSCBpbXBsZW1lbnRhdGlvbnMuIFByb3ZpZGVzIGNvcmUgdHJlZSB0cmF2ZXJzYWwgYW5kIHNwYXRpYWwgcXVlcnlcbiAqIG1ldGhvZHMuIFN1YmNsYXNzZXMgaW1wbGVtZW50IHByaW1pdGl2ZS1zcGVjaWZpYyBsb2dpYyBieSBvdmVycmlkaW5nIGB3cml0ZVByaW1pdGl2ZUJvdW5kc2BcbiAqIGFuZCByZWxhdGVkIGludGVybmFsIG1ldGhvZHMuXG4gKi9cbmV4cG9ydCBjbGFzcyBCVkgge1xuXG5cdGNvbnN0cnVjdG9yKCkge1xuXG5cdFx0dGhpcy5fcm9vdHMgPSBudWxsO1xuXHRcdHRoaXMucHJpbWl0aXZlQnVmZmVyID0gbnVsbDtcblx0XHR0aGlzLnByaW1pdGl2ZUJ1ZmZlclN0cmlkZSA9IG51bGw7XG5cblx0fVxuXG5cdGluaXQoIG9wdGlvbnMgKSB7XG5cblx0XHRvcHRpb25zID0ge1xuXHRcdFx0Li4uREVGQVVMVF9PUFRJT05TLFxuXHRcdFx0Li4ub3B0aW9ucyxcblx0XHR9O1xuXG5cdFx0aWYgKCAnbWF4TGVhZlNpemUnIGluIG9wdGlvbnMgKSB7XG5cblx0XHRcdGNvbnNvbGUud2FybiggJ0JWSDogXCJtYXhMZWFmU2l6ZVwiIG9wdGlvbiBoYXMgYmVlbiBkZXByZWNhdGVkLiBVc2UgXCJ0YXJnZXRMZWFmU2l6ZVwiLCBpbnN0ZWFkLicgKTtcblx0XHRcdG9wdGlvbnMgPSB7XG5cdFx0XHRcdC4uLm9wdGlvbnMsXG5cdFx0XHRcdHRhcmdldExlYWZTaXplOiBvcHRpb25zLm1heExlYWZTaXplLFxuXHRcdFx0fTtcblxuXHRcdH1cblxuXHRcdGJ1aWxkUGFja2VkVHJlZSggdGhpcywgb3B0aW9ucyApO1xuXG5cdH1cblxuXHRnZXRSb290UmFuZ2VzKCAvKiByYW5nZSAqLyApIHtcblxuXHRcdC8vIFRPRE86IGNhbiB3ZSBhdm9pZCBwYXNzaW5nIHJhbmdlIGluIGhlcmU/XG5cdFx0dGhyb3cgbmV3IEVycm9yKCAnQlZIOiBnZXRSb290UmFuZ2VzKCkgbm90IGltcGxlbWVudGVkJyApO1xuXG5cdH1cblxuXHQvLyB3cml0ZSB0aGUgaS10aCBwcmltaXRpdmUgYm91bmRzIGluIGEgNi12YWx1ZSBtaW4gLyBtYXggZm9ybWF0IHRvIHRoZSBidWZmZXJcblx0Ly8gc3RhcnRpbmcgYXQgdGhlIGdpdmVuIFwid3JpdGVPZmZzZXRcIlxuXHR3cml0ZVByaW1pdGl2ZUJvdW5kcyggLyogaSwgYnVmZmVyLCB3cml0ZU9mZnNldCAqLyApIHtcblxuXHRcdHRocm93IG5ldyBFcnJvciggJ0JWSDogd3JpdGVQcmltaXRpdmVCb3VuZHMoKSBub3QgaW1wbGVtZW50ZWQnICk7XG5cblx0fVxuXG5cdC8vIHdyaXRlcyB0aGUgdW5pb24gYm91bmRzIG9mIGFsbCBwcmltaXRpdmVzIGluIHRoZSBnaXZlbiByYW5nZSBpbiBhIG1pbiAvIG1heCBmb3JtYXRcblx0Ly8gdG8gdGhlIGJ1ZmZlclxuXHR3cml0ZVByaW1pdGl2ZVJhbmdlQm91bmRzKCBvZmZzZXQsIGNvdW50LCB0YXJnZXRCdWZmZXIsIGJhc2VJbmRleCApIHtcblxuXHRcdC8vIEluaXRpYWxpemUgYm91bmRzXG5cdFx0bGV0IG1pblggPSBJbmZpbml0eTtcblx0XHRsZXQgbWluWSA9IEluZmluaXR5O1xuXHRcdGxldCBtaW5aID0gSW5maW5pdHk7XG5cdFx0bGV0IG1heFggPSAtIEluZmluaXR5O1xuXHRcdGxldCBtYXhZID0gLSBJbmZpbml0eTtcblx0XHRsZXQgbWF4WiA9IC0gSW5maW5pdHk7XG5cblx0XHQvLyBjb21wdXRlIHVuaW9uIG9mIGFsbCBib3VuZHNcblx0XHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgZW5kID0gb2Zmc2V0ICsgY291bnQ7IGkgPCBlbmQ7IGkgKysgKSB7XG5cblx0XHRcdHRoaXMud3JpdGVQcmltaXRpdmVCb3VuZHMoIGksIF90ZW1wQnVmZmVyLCAwICk7XG5cblx0XHRcdC8vIGNvbXB1dGUgdW5pb25cblx0XHRcdGNvbnN0IFsgbHgsIGx5LCBseiwgcngsIHJ5LCByeiBdID0gX3RlbXBCdWZmZXI7XG5cdFx0XHRpZiAoIGx4IDwgbWluWCApIG1pblggPSBseDtcblx0XHRcdGlmICggcnggPiBtYXhYICkgbWF4WCA9IHJ4O1xuXHRcdFx0aWYgKCBseSA8IG1pblkgKSBtaW5ZID0gbHk7XG5cdFx0XHRpZiAoIHJ5ID4gbWF4WSApIG1heFkgPSByeTtcblx0XHRcdGlmICggbHogPCBtaW5aICkgbWluWiA9IGx6O1xuXHRcdFx0aWYgKCByeiA+IG1heFogKSBtYXhaID0gcno7XG5cblx0XHR9XG5cblx0XHQvLyB3cml0ZSBib3VuZHNcblx0XHR0YXJnZXRCdWZmZXJbIGJhc2VJbmRleCArIDAgXSA9IG1pblg7XG5cdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyAxIF0gPSBtaW5ZO1xuXHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgMiBdID0gbWluWjtcblx0XHR0YXJnZXRCdWZmZXJbIGJhc2VJbmRleCArIDMgXSA9IG1heFg7XG5cdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyA0IF0gPSBtYXhZO1xuXHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgNSBdID0gbWF4WjtcblxuXHRcdHJldHVybiB0YXJnZXRCdWZmZXI7XG5cblx0fVxuXG5cdGNvbXB1dGVQcmltaXRpdmVCb3VuZHMoIG9mZnNldCwgY291bnQsIHRhcmdldEJ1ZmZlciApIHtcblxuXHRcdGNvbnN0IGJvdW5kc09mZnNldCA9IHRhcmdldEJ1ZmZlci5vZmZzZXQgfHwgMDtcblx0XHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgZW5kID0gb2Zmc2V0ICsgY291bnQ7IGkgPCBlbmQ7IGkgKysgKSB7XG5cblx0XHRcdHRoaXMud3JpdGVQcmltaXRpdmVCb3VuZHMoIGksIF90ZW1wQnVmZmVyLCAwICk7XG5cblx0XHRcdC8vIGNvbnN0cnVjdGlvbiBwcmltaXRpdmUgYm91bmRzIHJlcXVpcmVzIGEgY2VudGVyICsgaGFsZiBleHRlbnRzIGZvcm1hdFxuXHRcdFx0Y29uc3QgWyBseCwgbHksIGx6LCByeCwgcnksIHJ6IF0gPSBfdGVtcEJ1ZmZlcjtcblxuXHRcdFx0Y29uc3QgY3ggPSAoIGx4ICsgcnggKSAvIDI7XG5cdFx0XHRjb25zdCBjeSA9ICggbHkgKyByeSApIC8gMjtcblx0XHRcdGNvbnN0IGN6ID0gKCBseiArIHJ6ICkgLyAyO1xuXG5cdFx0XHRjb25zdCBoeCA9ICggcnggLSBseCApIC8gMjtcblx0XHRcdGNvbnN0IGh5ID0gKCByeSAtIGx5ICkgLyAyO1xuXHRcdFx0Y29uc3QgaHogPSAoIHJ6IC0gbHogKSAvIDI7XG5cblx0XHRcdGNvbnN0IGJhc2VJbmRleCA9ICggaSAtIGJvdW5kc09mZnNldCApICogNjtcblx0XHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgMCBdID0gY3g7XG5cdFx0XHR0YXJnZXRCdWZmZXJbIGJhc2VJbmRleCArIDEgXSA9IGh4ICsgKCBNYXRoLmFicyggY3ggKSArIGh4ICkgKiBGTE9BVDMyX0VQU0lMT047XG5cdFx0XHR0YXJnZXRCdWZmZXJbIGJhc2VJbmRleCArIDIgXSA9IGN5O1xuXHRcdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyAzIF0gPSBoeSArICggTWF0aC5hYnMoIGN5ICkgKyBoeSApICogRkxPQVQzMl9FUFNJTE9OO1xuXHRcdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyA0IF0gPSBjejtcblx0XHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgNSBdID0gaHogKyAoIE1hdGguYWJzKCBjeiApICsgaHogKSAqIEZMT0FUMzJfRVBTSUxPTjtcblxuXHRcdH1cblxuXHRcdHJldHVybiB0YXJnZXRCdWZmZXI7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBBZGp1c3RzIGFsbCBwcmltaXRpdmUgb2Zmc2V0cyBzdG9yZWQgaW4gdGhlIEJWSCBsZWFmIG5vZGVzIGJ5IHRoZSBnaXZlbiB2YWx1ZS4gVXNlZnVsIHdoZW5cblx0ICogZ2VvbWV0cnkgYnVmZmVycyBoYXZlIGJlZW4gc2hpZnRlZCBvciBjb21wYWN0ZWQgKGUuZy4gd2hlbiBtZXJnaW5nIGdlb21ldHJpZXMpLlxuXHQgKiBAcGFyYW0ge251bWJlcn0gb2Zmc2V0XG5cdCAqL1xuXHRzaGlmdFByaW1pdGl2ZU9mZnNldHMoIG9mZnNldCApIHtcblxuXHRcdGNvbnN0IGluZGlyZWN0QnVmZmVyID0gdGhpcy5faW5kaXJlY3RCdWZmZXI7XG5cdFx0aWYgKCBpbmRpcmVjdEJ1ZmZlciApIHtcblxuXHRcdFx0Ly8gdGhlIG9mZnNldHMgYXJlIGVtYmVkZGVkIGluIHRoZSBpbmRpcmVjdCBidWZmZXJcblx0XHRcdGZvciAoIGxldCBpID0gMCwgbCA9IGluZGlyZWN0QnVmZmVyLmxlbmd0aDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdFx0aW5kaXJlY3RCdWZmZXJbIGkgXSArPSBvZmZzZXQ7XG5cblx0XHRcdH1cblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdC8vIG9mZnNldHMgYXJlIGVtYmVkZGVkIGluIHRoZSBsZWFmIG5vZGVzXG5cdFx0XHRjb25zdCByb290cyA9IHRoaXMuX3Jvb3RzO1xuXHRcdFx0Zm9yICggbGV0IHJvb3RJbmRleCA9IDA7IHJvb3RJbmRleCA8IHJvb3RzLmxlbmd0aDsgcm9vdEluZGV4ICsrICkge1xuXG5cdFx0XHRcdGNvbnN0IHJvb3QgPSByb290c1sgcm9vdEluZGV4IF07XG5cdFx0XHRcdGNvbnN0IHVpbnQzMkFycmF5ID0gbmV3IFVpbnQzMkFycmF5KCByb290ICk7XG5cdFx0XHRcdGNvbnN0IHVpbnQxNkFycmF5ID0gbmV3IFVpbnQxNkFycmF5KCByb290ICk7XG5cdFx0XHRcdGNvbnN0IHRvdGFsTm9kZXMgPSByb290LmJ5dGVMZW5ndGggLyBCWVRFU19QRVJfTk9ERTtcblx0XHRcdFx0Zm9yICggbGV0IG5vZGUgPSAwOyBub2RlIDwgdG90YWxOb2Rlczsgbm9kZSArKyApIHtcblxuXHRcdFx0XHRcdGNvbnN0IG5vZGUzMkluZGV4ID0gVUlOVDMyX1BFUl9OT0RFICogbm9kZTtcblx0XHRcdFx0XHRjb25zdCBub2RlMTZJbmRleCA9IDIgKiBub2RlMzJJbmRleDtcblx0XHRcdFx0XHRpZiAoIElTX0xFQUYoIG5vZGUxNkluZGV4LCB1aW50MTZBcnJheSApICkge1xuXG5cdFx0XHRcdFx0XHQvLyBvZmZzZXQgdmFsdWVcblx0XHRcdFx0XHRcdHVpbnQzMkFycmF5WyBub2RlMzJJbmRleCArIDYgXSArPSBvZmZzZXQ7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBUcmF2ZXJzZXMgYWxsIG5vZGVzIG9mIHRoZSBCVkgsIGludm9raW5nIGEgY2FsbGJhY2sgZm9yIGVhY2ggbm9kZS5cblx0ICpcblx0ICogRm9yIGxlYWYgbm9kZXMgdGhlIGNhbGxiYWNrIHJlY2VpdmVzIGAoIGRlcHRoLCBpc0xlYWYsIGJvdW5kaW5nRGF0YSwgb2Zmc2V0LCBjb3VudCApYC5cblx0ICogRm9yIGludGVybmFsIG5vZGVzIGl0IHJlY2VpdmVzIGAoIGRlcHRoLCBpc0xlYWYsIGJvdW5kaW5nRGF0YSwgc3BsaXRBeGlzIClgIGFuZCBtYXlcblx0ICogcmV0dXJuIGB0cnVlYCB0byBzdG9wIGRlc2NlbmRpbmcgaW50byB0aGF0IG5vZGUncyBjaGlsZHJlbi5cblx0ICpcblx0ICogQHBhcmFtIHtGdW5jdGlvbn0gY2FsbGJhY2tcblx0ICogQHBhcmFtIHtudW1iZXJ9IFtyb290SW5kZXg9MF1cblx0ICovXG5cdHRyYXZlcnNlKCBjYWxsYmFjaywgcm9vdEluZGV4ID0gMCApIHtcblxuXHRcdEJWSFRyYXZlcnNhbEhlbHBlci5zZXRCVkgoIHRoaXMsIHJvb3RJbmRleCApO1xuXHRcdEJWSFRyYXZlcnNhbEhlbHBlci50cmF2ZXJzZSggY2FsbGJhY2sgKTtcblx0XHRCVkhUcmF2ZXJzYWxIZWxwZXIucmVzZXQoKTtcblxuXHR9XG5cblx0LyoqXG5cdCAqIFJlZml0cyBhbGwgQlZIIG5vZGUgYm91bmRzIHRvIHJlZmxlY3QgdGhlIGN1cnJlbnQgcHJpbWl0aXZlIHBvc2l0aW9ucy4gRmFzdGVyIHRoYW5cblx0ICogcmVidWlsZGluZyB0aGUgQlZIIGJ1dCBwcm9kdWNlcyBhIGxlc3Mgb3B0aW1hbCB0cmVlIGFmdGVyIGxhcmdlIHZlcnRleCBkZWZvcm1hdGlvbnMuXG5cdCAqL1xuXHRyZWZpdCggLyogbm9kZUluZGljZXMgPSBudWxsICovICkge1xuXG5cdFx0Ly8gVE9ETzogYWRkIHN1cHBvcnQgZm9yIFwibm9kZUluZGljZXNcIlxuXHRcdC8vIGlmICggbm9kZUluZGljZXMgJiYgQXJyYXkuaXNBcnJheSggbm9kZUluZGljZXMgKSApIHtcblxuXHRcdC8vIFx0bm9kZUluZGljZXMgPSBuZXcgU2V0KCBub2RlSW5kaWNlcyApO1xuXG5cdFx0Ly8gfVxuXG5cdFx0Y29uc3Qgcm9vdHMgPSB0aGlzLl9yb290cztcblx0XHRmb3IgKCBsZXQgcm9vdEluZGV4ID0gMCwgcm9vdENvdW50ID0gcm9vdHMubGVuZ3RoOyByb290SW5kZXggPCByb290Q291bnQ7IHJvb3RJbmRleCArKyApIHtcblxuXHRcdFx0Y29uc3QgYnVmZmVyID0gcm9vdHNbIHJvb3RJbmRleCBdO1xuXHRcdFx0Y29uc3QgdWludDMyQXJyYXkgPSBuZXcgVWludDMyQXJyYXkoIGJ1ZmZlciApO1xuXHRcdFx0Y29uc3QgdWludDE2QXJyYXkgPSBuZXcgVWludDE2QXJyYXkoIGJ1ZmZlciApO1xuXHRcdFx0Y29uc3QgZmxvYXQzMkFycmF5ID0gbmV3IEZsb2F0MzJBcnJheSggYnVmZmVyICk7XG5cdFx0XHRjb25zdCB0b3RhbE5vZGVzID0gYnVmZmVyLmJ5dGVMZW5ndGggLyBCWVRFU19QRVJfTk9ERTtcblxuXHRcdFx0Ly8gVHJhdmVyc2Ugbm9kZXMgZnJvbSByaWdodCB0byBsZWZ0IHNvIGNoaWxkcmVuIGFyZSB1cGRhdGVkIGJlZm9yZSBwYXJlbnRzXG5cdFx0XHRmb3IgKCBsZXQgbm9kZUluZGV4ID0gdG90YWxOb2RlcyAtIDE7IG5vZGVJbmRleCA+PSAwOyBub2RlSW5kZXggLS0gKSB7XG5cblx0XHRcdFx0Y29uc3Qgbm9kZUluZGV4MzIgPSBub2RlSW5kZXggKiBVSU5UMzJfUEVSX05PREU7XG5cdFx0XHRcdGNvbnN0IG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXHRcdFx0XHRjb25zdCBpc0xlYWYgPSBJU19MRUFGKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblxuXHRcdFx0XHRpZiAoIGlzTGVhZiApIHtcblxuXHRcdFx0XHRcdC8vIGdldCB0aGUgYm91bmRzXG5cdFx0XHRcdFx0Y29uc3Qgb2Zmc2V0ID0gT0ZGU0VUKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRcdFx0XHRjb25zdCBjb3VudCA9IENPVU5UKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblx0XHRcdFx0XHR0aGlzLndyaXRlUHJpbWl0aXZlUmFuZ2VCb3VuZHMoIG9mZnNldCwgY291bnQsIF90ZW1wQnVmZmVyLCAwICk7XG5cblx0XHRcdFx0XHQvLyB3cml0ZSBkaXJlY3RseSB0byBub2RlIGJvdW5kcyAoYWxyZWFkeSBpbiBtaW4vbWF4IGZvcm1hdClcblx0XHRcdFx0XHRmbG9hdDMyQXJyYXkuc2V0KCBfdGVtcEJ1ZmZlciwgbm9kZUluZGV4MzIgKTtcblxuXHRcdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdFx0Y29uc3QgbGVmdCA9IExFRlRfTk9ERSggbm9kZUluZGV4MzIgKTtcblx0XHRcdFx0XHRjb25zdCByaWdodCA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXG5cdFx0XHRcdFx0Ly8gVW5pb24gdGhlIGJvdW5kcyBvZiBsZWZ0IGFuZCByaWdodCBjaGlsZHJlblxuXHRcdFx0XHRcdGZvciAoIGxldCBpID0gMDsgaSA8IDM7IGkgKysgKSB7XG5cblx0XHRcdFx0XHRcdGNvbnN0IGxlZnRNaW4gPSBmbG9hdDMyQXJyYXlbIGxlZnQgKyBpIF07XG5cdFx0XHRcdFx0XHRjb25zdCBsZWZ0TWF4ID0gZmxvYXQzMkFycmF5WyBsZWZ0ICsgaSArIDMgXTtcblx0XHRcdFx0XHRcdGNvbnN0IHJpZ2h0TWluID0gZmxvYXQzMkFycmF5WyByaWdodCArIGkgXTtcblx0XHRcdFx0XHRcdGNvbnN0IHJpZ2h0TWF4ID0gZmxvYXQzMkFycmF5WyByaWdodCArIGkgKyAzIF07XG5cblx0XHRcdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyBpIF0gPSBsZWZ0TWluIDwgcmlnaHRNaW4gPyBsZWZ0TWluIDogcmlnaHRNaW47XG5cdFx0XHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgaSArIDMgXSA9IGxlZnRNYXggPiByaWdodE1heCA/IGxlZnRNYXggOiByaWdodE1heDtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHR9XG5cblx0LyoqXG5cdCAqIENvbXB1dGVzIHRoZSBheGlzLWFsaWduZWQgYm91bmRpbmcgYm94IG9mIGFsbCBwcmltaXRpdmVzIGluIHRoZSBCVkguXG5cdCAqIEBwYXJhbSB7Qm94M30gdGFyZ2V0IC0gVGFyZ2V0IGJveCB0byB3cml0ZSB0aGUgcmVzdWx0IGludG8uXG5cdCAqIEByZXR1cm5zIHtCb3gzfVxuXHQgKi9cblx0Z2V0Qm91bmRpbmdCb3goIHRhcmdldCApIHtcblxuXHRcdHRhcmdldC5tYWtlRW1wdHkoKTtcblxuXHRcdGNvbnN0IHJvb3RzID0gdGhpcy5fcm9vdHM7XG5cdFx0cm9vdHMuZm9yRWFjaCggYnVmZmVyID0+IHtcblxuXHRcdFx0YXJyYXlUb0JveCggMCwgbmV3IEZsb2F0MzJBcnJheSggYnVmZmVyICksIF90ZW1wQm94ICk7XG5cdFx0XHR0YXJnZXQudW5pb24oIF90ZW1wQm94ICk7XG5cblx0XHR9ICk7XG5cblx0XHRyZXR1cm4gdGFyZ2V0O1xuXG5cdH1cblxuXHQvKipcblx0ICogQSBnZW5lcmFsaXplZCB0cmF2ZXJzYWwgZnVuY3Rpb24gZm9yIHBlcmZvcm1pbmcgc3BhdGlhbCBxdWVyaWVzIGFnYWluc3QgdGhlIEJWSC4gUmV0dXJuc1xuXHQgKiBgdHJ1ZWAgYXMgc29vbiBhcyBhIHByaW1pdGl2ZSBoYXMgYmVlbiByZXBvcnRlZCBhcyBpbnRlcnNlY3RlZC4gVGhlIHRyZWUgaXMgdHJhdmVyc2VkXG5cdCAqIGRlcHRoLWZpcnN0OyBgYm91bmRzVHJhdmVyc2VPcmRlcmAgY29udHJvbHMgd2hpY2ggY2hpbGQgaXMgdmlzaXRlZCBmaXJzdC4gUmV0dXJuaW5nXG5cdCAqIGBDT05UQUlORURgIGZyb20gYGludGVyc2VjdHNCb3VuZHNgIHNraXBzIGZ1cnRoZXIgY2hpbGQgdHJhdmVyc2FsIGFuZCBpbnRlcnNlY3RzIGFsbFxuXHQgKiBwcmltaXRpdmVzIGluIHRoYXQgc3VidHJlZSBpbW1lZGlhdGVseS5cblx0ICpcblx0ICogQHBhcmFtIHtPYmplY3R9IGNhbGxiYWNrc1xuXHQgKiBAcGFyYW0ge0ludGVyc2VjdHNCb3VuZHNDYWxsYmFja30gY2FsbGJhY2tzLmludGVyc2VjdHNCb3VuZHNcblx0ICogQHBhcmFtIHtJbnRlcnNlY3RzUmFuZ2VDYWxsYmFja30gW2NhbGxiYWNrcy5pbnRlcnNlY3RzUmFuZ2VdXG5cdCAqIEBwYXJhbSB7Qm91bmRzVHJhdmVyc2VPcmRlckNhbGxiYWNrfSBbY2FsbGJhY2tzLmJvdW5kc1RyYXZlcnNlT3JkZXJdXG5cdCAqIEByZXR1cm5zIHtib29sZWFufVxuXHQgKi9cblx0Ly8gVE9ETzogc2VlIGlmIHdlIGNhbiBnZXQgcmlkIG9mIFwiaXRlcmF0ZUZ1bmNcIiBoZXJlIGFzIHdlbGwgYXMgdGhlIHByaW1pdGl2ZSBzbyB0aGUgZnVuY3Rpb25cblx0Ly8gQVBJIGFsaWducyB3aXRoIHRoZSBcInNoYXBlY2FzdFwiIGltcGxlbWVudGF0aW9uXG5cdHNoYXBlY2FzdCggY2FsbGJhY2tzICkge1xuXG5cdFx0Ly8gVE9ETzogY2FuIHdlIGdldCByaWQgb2YgXCJzY3JhdGNoUHJpbWl0aXZlXCIgYW5kIC8gb3IgXCJpdGVyYXRlXCI/IE9yIG1lcmdlIHRoZW0gc29tZWhvd1xuXHRcdGxldCB7XG5cdFx0XHRib3VuZHNUcmF2ZXJzZU9yZGVyLFxuXHRcdFx0aW50ZXJzZWN0c0JvdW5kcyxcblx0XHRcdGludGVyc2VjdHNSYW5nZSxcblx0XHRcdGludGVyc2VjdHNQcmltaXRpdmUsXG5cdFx0XHRzY3JhdGNoUHJpbWl0aXZlLFxuXHRcdFx0aXRlcmF0ZSxcblx0XHR9ID0gY2FsbGJhY2tzO1xuXG5cdFx0Ly8gd3JhcCB0aGUgaW50ZXJzZWN0c1JhbmdlIGZ1bmN0aW9uXG5cdFx0aWYgKCBpbnRlcnNlY3RzUmFuZ2UgJiYgaW50ZXJzZWN0c1ByaW1pdGl2ZSApIHtcblxuXHRcdFx0Y29uc3Qgb3JpZ2luYWxJbnRlcnNlY3RzUmFuZ2UgPSBpbnRlcnNlY3RzUmFuZ2U7XG5cdFx0XHRpbnRlcnNlY3RzUmFuZ2UgPSAoIG9mZnNldCwgY291bnQsIGNvbnRhaW5lZCwgZGVwdGgsIG5vZGVJbmRleCApID0+IHtcblxuXHRcdFx0XHRpZiAoICEgb3JpZ2luYWxJbnRlcnNlY3RzUmFuZ2UoIG9mZnNldCwgY291bnQsIGNvbnRhaW5lZCwgZGVwdGgsIG5vZGVJbmRleCApICkge1xuXG5cdFx0XHRcdFx0cmV0dXJuIGl0ZXJhdGUoIG9mZnNldCwgY291bnQsIHRoaXMsIGludGVyc2VjdHNQcmltaXRpdmUsIGNvbnRhaW5lZCwgZGVwdGgsIHNjcmF0Y2hQcmltaXRpdmUgKTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdH07XG5cblx0XHR9IGVsc2UgaWYgKCAhIGludGVyc2VjdHNSYW5nZSApIHtcblxuXHRcdFx0aWYgKCBpbnRlcnNlY3RzUHJpbWl0aXZlICkge1xuXG5cdFx0XHRcdGludGVyc2VjdHNSYW5nZSA9ICggb2Zmc2V0LCBjb3VudCwgY29udGFpbmVkLCBkZXB0aCApID0+IHtcblxuXHRcdFx0XHRcdHJldHVybiBpdGVyYXRlKCBvZmZzZXQsIGNvdW50LCB0aGlzLCBpbnRlcnNlY3RzUHJpbWl0aXZlLCBjb250YWluZWQsIGRlcHRoLCBzY3JhdGNoUHJpbWl0aXZlICk7XG5cblx0XHRcdFx0fTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRpbnRlcnNlY3RzUmFuZ2UgPSAoIG9mZnNldCwgY291bnQsIGNvbnRhaW5lZCApID0+IHtcblxuXHRcdFx0XHRcdHJldHVybiBjb250YWluZWQ7XG5cblx0XHRcdFx0fTtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0Ly8gcnVuIHNoYXBlY2FzdFxuXHRcdGxldCByZXN1bHQgPSBmYWxzZTtcblx0XHRsZXQgbm9kZU9mZnNldCA9IDA7XG5cdFx0Y29uc3Qgcm9vdHMgPSB0aGlzLl9yb290cztcblx0XHRmb3IgKCBsZXQgaSA9IDAsIGwgPSByb290cy5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCByb290ID0gcm9vdHNbIGkgXTtcblx0XHRcdHJlc3VsdCA9IHNoYXBlY2FzdEZ1bmMoIHRoaXMsIGksIGludGVyc2VjdHNCb3VuZHMsIGludGVyc2VjdHNSYW5nZSwgYm91bmRzVHJhdmVyc2VPcmRlciwgbm9kZU9mZnNldCApO1xuXG5cdFx0XHRpZiAoIHJlc3VsdCApIHtcblxuXHRcdFx0XHRicmVhaztcblxuXHRcdFx0fVxuXG5cdFx0XHRub2RlT2Zmc2V0ICs9IHJvb3QuYnl0ZUxlbmd0aCAvIEJZVEVTX1BFUl9OT0RFO1xuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHJlc3VsdDtcblxuXHR9XG5cblx0LyoqXG5cdCAqIFNpbXVsdGFuZW91c2x5IHRyYXZlcnNlcyB0d28gQlZIIHN0cnVjdHVyZXMgdG8gZmluZCBpbnRlcnNlY3RpbmcgcHJpbWl0aXZlIHBhaXJzLiBSZXR1cm5zXG5cdCAqIGB0cnVlYCBhcyBzb29uIGFzIGFueSBpbnRlcnNlY3Rpb24gaXMgcmVwb3J0ZWQuIEJvdGggdHJlZXMgYXJlIHRyYXZlcnNlZCBkZXB0aC1maXJzdCB3aXRoXG5cdCAqIGFsdGVybmF0aW5nIGRlc2NlbnQuIGBtYXRyaXhUb0xvY2FsYCB0cmFuc2Zvcm1zIGBvdGhlckJ2aGAgaW50byB0aGUgbG9jYWwgc3BhY2Ugb2YgdGhpcyBCVkguXG5cdCAqXG5cdCAqIEBwYXJhbSB7QlZIfSBvdGhlckJ2aFxuXHQgKiBAcGFyYW0ge01hdHJpeDR9IG1hdHJpeFRvTG9jYWxcblx0ICogQHBhcmFtIHtPYmplY3R9IGNhbGxiYWNrc1xuXHQgKiBAcGFyYW0ge0ludGVyc2VjdHNSYW5nZXNDYWxsYmFja30gY2FsbGJhY2tzLmludGVyc2VjdHNSYW5nZXNcblx0ICogQHJldHVybnMge2Jvb2xlYW59XG5cdCAqL1xuXHRidmhjYXN0KCBvdGhlckJ2aCwgbWF0cml4VG9Mb2NhbCwgY2FsbGJhY2tzICkge1xuXG5cdFx0bGV0IHsgaW50ZXJzZWN0c1JhbmdlcyB9ID0gY2FsbGJhY2tzO1xuXHRcdHJldHVybiBidmhjYXN0KCB0aGlzLCBvdGhlckJ2aCwgbWF0cml4VG9Mb2NhbCwgaW50ZXJzZWN0c1JhbmdlcyApO1xuXG5cblx0fVxuXG59XG4iLCAiLy8gU3BsaXQgc3RyYXRlZ3kgY29uc3RhbnRzXG5cbi8qKlxuICogT3B0aW9uIGZvciBzcGxpdHRpbmcgZWFjaCBCVkggbm9kZSBkb3duIHRoZSBjZW50ZXIgb2YgdGhlIGxvbmdlc3QgYXhpcyBvZiB0aGUgYm91bmRzLlxuICpcbiAqIFRoaXMgaXMgdGhlIGZhc3Rlc3QgY29uc3RydWN0aW9uIG9wdGlvbiBhbmQgd2lsbCB5aWVsZCBhIGdvb2QsIHBlcmZvcm1hbnQgYm91bmRzLlxuICogQHR5cGUge251bWJlcn1cbiAqL1xuZXhwb3J0IGNvbnN0IENFTlRFUiA9IDA7XG5cbi8qKlxuICogT3B0aW9uIGZvciBzcGxpdHRpbmcgZWFjaCBCVkggbm9kZSBhdCB0aGUgYXZlcmFnZSBwb2ludCBhbG9uZyB0aGUgbG9uZ2VzdCBheGlzIGZvclxuICogYWxsIHRyaWFuZ2xlIGNlbnRyb2lkcyBpbiB0aGUgYm91bmRzLlxuICpcbiAqIFRoaXMgc3RyYXRlZ3kgbWF5IGJlIGJldHRlciB0aGFuIGBDRU5URVJgIHdpdGggc29tZSBnZW9tZXRyeS5cbiAqIEB0eXBlIHtudW1iZXJ9XG4gKi9cbmV4cG9ydCBjb25zdCBBVkVSQUdFID0gMTtcblxuLyoqXG4gKiBPcHRpb24gdG8gdXNlIGEgU3VyZmFjZSBBcmVhIEhldXJpc3RpYyB0byBzcGxpdCB0aGUgYm91bmRzIG1vcmUgb3B0aW1hbGx5LiBUaGlzIFNBSFxuICogaW1wbGVtZW50YXRpb24gdGVzdHMgOCBkaXNjcmV0ZSBzcGxpdHMgaW4gZWFjaCBub2RlIGFsb25nIGVhY2ggYXhpcyB0byBkZXRlcm1pbmVcbiAqIHdoaWNoIHNwbGl0IGlzIHRoZSBsb3dlc3QgY29zdCwgb3IgZXZlcnkgcHJpbWl0aXZlIGNlbnRlciBpbiBzbWFsbCBub2Rlcy5cbiAqXG4gKiBUaGlzIGlzIHRoZSBzbG93ZXN0IGNvbnN0cnVjdGlvbiBvcHRpb24gYnV0IHdpbGwgeWllbGQgdGhlIGJlc3QgYm91bmRzIG9mIHRoZSB0aHJlZVxuICogb3B0aW9ucyBhbmQgdXNlIHRoZSBsZWFzdCBtZW1vcnkuXG4gKiBAdHlwZSB7bnVtYmVyfVxuICovXG5leHBvcnQgY29uc3QgU0FIID0gMjtcblxuLy8gVHJhdmVyc2FsIGNvbnN0YW50c1xuXG4vKipcbiAqIEluZGljYXRlcyB0aGUgc2hhcGUgZGlkIG5vdCBpbnRlcnNlY3QgdGhlIGdpdmVuIGJvdW5kaW5nIGJveC5cbiAqIEB0eXBlIHtudW1iZXJ9XG4gKi9cbmV4cG9ydCBjb25zdCBOT1RfSU5URVJTRUNURUQgPSAwO1xuXG4vKipcbiAqIEluZGljYXRlcyB0aGUgc2hhcGUgZGlkIGludGVyc2VjdCB0aGUgZ2l2ZW4gYm91bmRpbmcgYm94LlxuICogQHR5cGUge251bWJlcn1cbiAqL1xuZXhwb3J0IGNvbnN0IElOVEVSU0VDVEVEID0gMTtcblxuLyoqXG4gKiBJbmRpY2F0ZSB0aGUgc2hhcGUgZW50aXJlbHkgY29udGFpbnMgdGhlIGdpdmVuIGJvdW5kaW5nIGJveC5cbiAqIEB0eXBlIHtudW1iZXJ9XG4gKi9cbmV4cG9ydCBjb25zdCBDT05UQUlORUQgPSAyO1xuXG4vKipcbiAqIEluZGljYXRlcyB0aGUgc2hhcGUgaW50ZXJzZWN0ZWQgdGhlIGdpdmVuIHJhbmdlIGFuZCB0aGUgdHJhdmVyc2FsIHNob3VsZCBzdG9wLlxuICogQHR5cGUge251bWJlcn1cbiAqL1xuZXhwb3J0IGNvbnN0IFNUT1BfVFJBVkVSU0FMID0gMztcblxuLy8gU0FIIGNvc3QgY29uc3RhbnRzXG4vLyBUT0RPOiBob25lIHRoZXNlIGNvc3RzIG1vcmUuIFRoZSByZWxhdGl2ZSBkaWZmZXJlbmNlIGJldHdlZW4gdGhlbSBzaG91bGQgYmUgdGhlXG4vLyBkaWZmZXJlbmNlIGluIG1lYXN1cmVkIHRpbWUgdG8gcGVyZm9ybSBhIHByaW1pdGl2ZSBpbnRlcnNlY3Rpb24gdnMgdHJhdmVyc2luZ1xuLy8gYm91bmRzLlxuLy8gVE9ETzogY291bGQgYmUgdHVuZWQgcGVyIHByaW1pdGl2ZSB0eXBlICh0cmlhbmdsZXMgdnMgbGluZXMgdnMgcG9pbnRzKVxuZXhwb3J0IGNvbnN0IFBSSU1JVElWRV9JTlRFUlNFQ1RfQ09TVCA9IDEuMjU7XG5leHBvcnQgY29uc3QgVFJBVkVSU0FMX0NPU1QgPSAxO1xuXG5cbi8vIEJ1aWxkIGNvbnN0YW50c1xuZXhwb3J0IGNvbnN0IEJZVEVTX1BFUl9OT0RFID0gNiAqIDQgKyA0ICsgNDtcbmV4cG9ydCBjb25zdCBVSU5UMzJfUEVSX05PREUgPSBCWVRFU19QRVJfTk9ERSAvIDQ7XG5leHBvcnQgY29uc3QgSVNfTEVBRk5PREVfRkxBRyA9IDB4RkZGRjtcblxuLy8gQml0IG1hc2tzIGZvciAzMiBiaXQgbm9kZSBkYXRhXG5leHBvcnQgY29uc3QgTEVBRk5PREVfTUFTS18zMiA9IElTX0xFQUZOT0RFX0ZMQUcgPDwgMTY7XG5cbi8vIEVQU0lMT04gZm9yIGNvbXB1dGluZyBmbG9hdGluZyBwb2ludCBlcnJvciBkdXJpbmcgYnVpbGRcbi8vIGh0dHBzOi8vZW4ud2lraXBlZGlhLm9yZy93aWtpL01hY2hpbmVfZXBzaWxvbiNWYWx1ZXNfZm9yX3N0YW5kYXJkX2hhcmR3YXJlX2Zsb2F0aW5nX3BvaW50X2FyaXRobWV0aWNzXG5leHBvcnQgY29uc3QgRkxPQVQzMl9FUFNJTE9OID0gTWF0aC5wb3coIDIsIC0gMjQgKTtcblxuZXhwb3J0IGNvbnN0IFNLSVBfR0VORVJBVElPTiA9IFN5bWJvbCggJ1NLSVBfR0VORVJBVElPTicgKTtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfT1BUSU9OUyA9IHtcblx0c3RyYXRlZ3k6IENFTlRFUixcblx0bWF4RGVwdGg6IDQwLFxuXHR0YXJnZXRMZWFmU2l6ZTogMTAsXG5cdHVzZVNoYXJlZEFycmF5QnVmZmVyOiBmYWxzZSxcblx0c2V0Qm91bmRpbmdCb3g6IHRydWUsXG5cdG9uUHJvZ3Jlc3M6IG51bGwsXG5cdGluZGlyZWN0OiBmYWxzZSxcblx0dmVyYm9zZTogdHJ1ZSxcblx0cmFuZ2U6IG51bGwsXG5cdFsgU0tJUF9HRU5FUkFUSU9OIF06IGZhbHNlLFxufTtcblxuIiwgImV4cG9ydCBmdW5jdGlvbiBhcnJheVRvQm94KCBub2RlSW5kZXgzMiwgYXJyYXksIHRhcmdldCApIHtcblxuXHR0YXJnZXQubWluLnggPSBhcnJheVsgbm9kZUluZGV4MzIgXTtcblx0dGFyZ2V0Lm1pbi55ID0gYXJyYXlbIG5vZGVJbmRleDMyICsgMSBdO1xuXHR0YXJnZXQubWluLnogPSBhcnJheVsgbm9kZUluZGV4MzIgKyAyIF07XG5cblx0dGFyZ2V0Lm1heC54ID0gYXJyYXlbIG5vZGVJbmRleDMyICsgMyBdO1xuXHR0YXJnZXQubWF4LnkgPSBhcnJheVsgbm9kZUluZGV4MzIgKyA0IF07XG5cdHRhcmdldC5tYXgueiA9IGFycmF5WyBub2RlSW5kZXgzMiArIDUgXTtcblxuXHRyZXR1cm4gdGFyZ2V0O1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBtYWtlRW1wdHlCb3VuZHMoIHRhcmdldCApIHtcblxuXHR0YXJnZXRbIDAgXSA9IHRhcmdldFsgMSBdID0gdGFyZ2V0WyAyIF0gPSBJbmZpbml0eTtcblx0dGFyZ2V0WyAzIF0gPSB0YXJnZXRbIDQgXSA9IHRhcmdldFsgNSBdID0gLSBJbmZpbml0eTtcblxufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0TG9uZ2VzdEVkZ2VJbmRleCggYm91bmRzICkge1xuXG5cdGxldCBzcGxpdERpbUlkeCA9IC0gMTtcblx0bGV0IHNwbGl0RGlzdCA9IC0gSW5maW5pdHk7XG5cblx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdGNvbnN0IGRpc3QgPSBib3VuZHNbIGkgKyAzIF0gLSBib3VuZHNbIGkgXTtcblx0XHRpZiAoIGRpc3QgPiBzcGxpdERpc3QgKSB7XG5cblx0XHRcdHNwbGl0RGlzdCA9IGRpc3Q7XG5cdFx0XHRzcGxpdERpbUlkeCA9IGk7XG5cblx0XHR9XG5cblx0fVxuXG5cdHJldHVybiBzcGxpdERpbUlkeDtcblxufVxuXG4vLyBleHBhbmRzIHRoZSBnaXZlbiBib3VuZHMgYnkgdGhlIHByb3ZpZGVkIHByaW1pdGl2ZSBib3VuZHNcbmV4cG9ydCBmdW5jdGlvbiBleHBhbmRCeVByaW1pdGl2ZUJvdW5kcyggc3RhcnRJbmRleCwgcHJpbWl0aXZlQm91bmRzLCBib3VuZHMgKSB7XG5cblx0Zm9yICggbGV0IGQgPSAwOyBkIDwgMzsgZCArKyApIHtcblxuXHRcdGNvbnN0IHRDZW50ZXIgPSBwcmltaXRpdmVCb3VuZHNbIHN0YXJ0SW5kZXggKyAyICogZCBdO1xuXHRcdGNvbnN0IHRIYWxmID0gcHJpbWl0aXZlQm91bmRzWyBzdGFydEluZGV4ICsgMiAqIGQgKyAxIF07XG5cblx0XHRjb25zdCB0TWluID0gdENlbnRlciAtIHRIYWxmO1xuXHRcdGNvbnN0IHRNYXggPSB0Q2VudGVyICsgdEhhbGY7XG5cblx0XHRpZiAoIHRNaW4gPCBib3VuZHNbIGQgXSApIHtcblxuXHRcdFx0Ym91bmRzWyBkIF0gPSB0TWluO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCB0TWF4ID4gYm91bmRzWyBkICsgMyBdICkge1xuXG5cdFx0XHRib3VuZHNbIGQgKyAzIF0gPSB0TWF4O1xuXG5cdFx0fVxuXG5cdH1cblxufVxuXG4vLyBjb21wdXRlIGJvdW5kcyBzdXJmYWNlIGFyZWFcbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlU3VyZmFjZUFyZWEoIGJvdW5kcyApIHtcblxuXHRjb25zdCBkMCA9IGJvdW5kc1sgMyBdIC0gYm91bmRzWyAwIF07XG5cdGNvbnN0IGQxID0gYm91bmRzWyA0IF0gLSBib3VuZHNbIDEgXTtcblx0Y29uc3QgZDIgPSBib3VuZHNbIDUgXSAtIGJvdW5kc1sgMiBdO1xuXG5cdHJldHVybiAyICogKCBkMCAqIGQxICsgZDEgKiBkMiArIGQyICogZDAgKTtcblxufVxuIiwgImltcG9ydCB7IElTX0xFQUZOT0RFX0ZMQUcsIFVJTlQzMl9QRVJfTk9ERSB9IGZyb20gJy4uL0NvbnN0YW50cy5qcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBJU19MRUFGKCBuMTYsIHVpbnQxNkFycmF5ICkge1xuXG5cdHJldHVybiB1aW50MTZBcnJheVsgbjE2ICsgMTUgXSA9PT0gSVNfTEVBRk5PREVfRkxBRztcblxufVxuXG5leHBvcnQgZnVuY3Rpb24gT0ZGU0VUKCBuMzIsIHVpbnQzMkFycmF5ICkge1xuXG5cdHJldHVybiB1aW50MzJBcnJheVsgbjMyICsgNiBdO1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBDT1VOVCggbjE2LCB1aW50MTZBcnJheSApIHtcblxuXHRyZXR1cm4gdWludDE2QXJyYXlbIG4xNiArIDE0IF07XG5cbn1cblxuLy8gUmV0dXJucyB0aGUgdWludDMyLWFsaWduZWQgb2Zmc2V0IG9mIHRoZSBsZWZ0IGNoaWxkIG5vZGUgZm9yIHBlcmZvcm1hbmNlXG5leHBvcnQgZnVuY3Rpb24gTEVGVF9OT0RFKCBuMzIgKSB7XG5cblx0cmV0dXJuIG4zMiArIFVJTlQzMl9QRVJfTk9ERTtcblxufVxuXG4vLyBSZXR1cm5zIHRoZSB1aW50MzItYWxpZ25lZCBvZmZzZXQgb2YgdGhlIHJpZ2h0IGNoaWxkIG5vZGUgZm9yIHBlcmZvcm1hbmNlXG5leHBvcnQgZnVuY3Rpb24gUklHSFRfTk9ERSggbjMyLCB1aW50MzJBcnJheSApIHtcblxuXHQvLyBzdG9yZWQgdmFsdWUgaXMgcmVsYXRpdmUgb2Zmc2V0IGZyb20gcGFyZW50LCBjb252ZXJ0IHRvIGFic29sdXRlIHVpbnQzMiBpbmRleFxuXHRjb25zdCByZWxhdGl2ZU9mZnNldCA9IHVpbnQzMkFycmF5WyBuMzIgKyA2IF07XG5cdHJldHVybiBuMzIgKyByZWxhdGl2ZU9mZnNldCAqIFVJTlQzMl9QRVJfTk9ERTtcblxufVxuXG5leHBvcnQgZnVuY3Rpb24gU1BMSVRfQVhJUyggbjMyLCB1aW50MzJBcnJheSApIHtcblxuXHRyZXR1cm4gdWludDMyQXJyYXlbIG4zMiArIDcgXTtcblxufVxuXG5leHBvcnQgZnVuY3Rpb24gQk9VTkRJTkdfREFUQV9JTkRFWCggbjMyICkge1xuXG5cdHJldHVybiBuMzI7XG5cbn1cbiIsICIvLyBjb21wdXRlcyB0aGUgdW5pb24gb2YgdGhlIGJvdW5kcyBvZiBhbGwgb2YgdGhlIGdpdmVuIHByaW1pdGl2ZXMgYW5kIHB1dHMgdGhlIHJlc3VsdGluZyBib3ggaW4gXCJ0YXJnZXRcIi5cbi8vIEEgYm91bmRpbmcgYm94IGlzIGNvbXB1dGVkIGZvciB0aGUgY2VudHJvaWRzIG9mIHRoZSBwcmltaXRpdmVzLCBhcyB3ZWxsLCBhbmQgcGxhY2VkIGluIFwiY2VudHJvaWRUYXJnZXRcIi5cbi8vIFRoZXNlIGFyZSBjb21wdXRlZCB0b2dldGhlciB0byBhdm9pZCByZWR1bmRhbnQgYWNjZXNzZXMgdG8gYm91bmRzIGFycmF5LlxuZXhwb3J0IGZ1bmN0aW9uIGdldEJvdW5kcyggcHJpbWl0aXZlQm91bmRzLCBvZmZzZXQsIGNvdW50LCB0YXJnZXQsIGNlbnRyb2lkVGFyZ2V0ICkge1xuXG5cdGxldCBtaW54ID0gSW5maW5pdHk7XG5cdGxldCBtaW55ID0gSW5maW5pdHk7XG5cdGxldCBtaW56ID0gSW5maW5pdHk7XG5cdGxldCBtYXh4ID0gLSBJbmZpbml0eTtcblx0bGV0IG1heHkgPSAtIEluZmluaXR5O1xuXHRsZXQgbWF4eiA9IC0gSW5maW5pdHk7XG5cblx0bGV0IGNtaW54ID0gSW5maW5pdHk7XG5cdGxldCBjbWlueSA9IEluZmluaXR5O1xuXHRsZXQgY21pbnogPSBJbmZpbml0eTtcblx0bGV0IGNtYXh4ID0gLSBJbmZpbml0eTtcblx0bGV0IGNtYXh5ID0gLSBJbmZpbml0eTtcblx0bGV0IGNtYXh6ID0gLSBJbmZpbml0eTtcblxuXHRjb25zdCBib3VuZHNPZmZzZXQgPSBwcmltaXRpdmVCb3VuZHMub2Zmc2V0IHx8IDA7XG5cdGZvciAoIGxldCBpID0gKCBvZmZzZXQgLSBib3VuZHNPZmZzZXQgKSAqIDYsIGVuZCA9ICggb2Zmc2V0ICsgY291bnQgLSBib3VuZHNPZmZzZXQgKSAqIDY7IGkgPCBlbmQ7IGkgKz0gNiApIHtcblxuXHRcdGNvbnN0IGN4ID0gcHJpbWl0aXZlQm91bmRzWyBpICsgMCBdO1xuXHRcdGNvbnN0IGh4ID0gcHJpbWl0aXZlQm91bmRzWyBpICsgMSBdO1xuXHRcdGNvbnN0IGx4ID0gY3ggLSBoeDtcblx0XHRjb25zdCByeCA9IGN4ICsgaHg7XG5cdFx0aWYgKCBseCA8IG1pbnggKSBtaW54ID0gbHg7XG5cdFx0aWYgKCByeCA+IG1heHggKSBtYXh4ID0gcng7XG5cdFx0aWYgKCBjeCA8IGNtaW54ICkgY21pbnggPSBjeDtcblx0XHRpZiAoIGN4ID4gY21heHggKSBjbWF4eCA9IGN4O1xuXG5cdFx0Y29uc3QgY3kgPSBwcmltaXRpdmVCb3VuZHNbIGkgKyAyIF07XG5cdFx0Y29uc3QgaHkgPSBwcmltaXRpdmVCb3VuZHNbIGkgKyAzIF07XG5cdFx0Y29uc3QgbHkgPSBjeSAtIGh5O1xuXHRcdGNvbnN0IHJ5ID0gY3kgKyBoeTtcblx0XHRpZiAoIGx5IDwgbWlueSApIG1pbnkgPSBseTtcblx0XHRpZiAoIHJ5ID4gbWF4eSApIG1heHkgPSByeTtcblx0XHRpZiAoIGN5IDwgY21pbnkgKSBjbWlueSA9IGN5O1xuXHRcdGlmICggY3kgPiBjbWF4eSApIGNtYXh5ID0gY3k7XG5cblx0XHRjb25zdCBjeiA9IHByaW1pdGl2ZUJvdW5kc1sgaSArIDQgXTtcblx0XHRjb25zdCBoeiA9IHByaW1pdGl2ZUJvdW5kc1sgaSArIDUgXTtcblx0XHRjb25zdCBseiA9IGN6IC0gaHo7XG5cdFx0Y29uc3QgcnogPSBjeiArIGh6O1xuXHRcdGlmICggbHogPCBtaW56ICkgbWlueiA9IGx6O1xuXHRcdGlmICggcnogPiBtYXh6ICkgbWF4eiA9IHJ6O1xuXHRcdGlmICggY3ogPCBjbWlueiApIGNtaW56ID0gY3o7XG5cdFx0aWYgKCBjeiA+IGNtYXh6ICkgY21heHogPSBjejtcblxuXHR9XG5cblx0dGFyZ2V0WyAwIF0gPSBtaW54O1xuXHR0YXJnZXRbIDEgXSA9IG1pbnk7XG5cdHRhcmdldFsgMiBdID0gbWluejtcblxuXHR0YXJnZXRbIDMgXSA9IG1heHg7XG5cdHRhcmdldFsgNCBdID0gbWF4eTtcblx0dGFyZ2V0WyA1IF0gPSBtYXh6O1xuXG5cdGNlbnRyb2lkVGFyZ2V0WyAwIF0gPSBjbWlueDtcblx0Y2VudHJvaWRUYXJnZXRbIDEgXSA9IGNtaW55O1xuXHRjZW50cm9pZFRhcmdldFsgMiBdID0gY21pbno7XG5cblx0Y2VudHJvaWRUYXJnZXRbIDMgXSA9IGNtYXh4O1xuXHRjZW50cm9pZFRhcmdldFsgNCBdID0gY21heHk7XG5cdGNlbnRyb2lkVGFyZ2V0WyA1IF0gPSBjbWF4ejtcblxufVxuIiwgImltcG9ydCB7IGdldExvbmdlc3RFZGdlSW5kZXgsIGNvbXB1dGVTdXJmYWNlQXJlYSwgZXhwYW5kQnlQcmltaXRpdmVCb3VuZHMgfSBmcm9tICcuLi8uLi91dGlscy9BcnJheUJveFV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBDRU5URVIsIEFWRVJBR0UsIFNBSCwgUFJJTUlUSVZFX0lOVEVSU0VDVF9DT1NULCBUUkFWRVJTQUxfQ09TVCB9IGZyb20gJy4uL0NvbnN0YW50cy5qcyc7XG5cbmNvbnN0IEJJTl9DT1VOVCA9IDg7XG5cbi8vIG5vZGVzIHdpdGggZmV3ZXIgcHJpbWl0aXZlcyB0aGFuIHRoaXMgdGVzdCBhIHNwbGl0IGF0IGV2ZXJ5IHByaW1pdGl2ZSBjZW50ZXIgaW5zdGVhZCBvZiBiaW5uaW5nXG5jb25zdCBTV0VFUF9DT1VOVCA9IDg7XG5cbi8vIHBlciBiaW4gcHJpbWl0aXZlIGNvdW50IGFuZCBib3VuZHMsIGFuZCB0aGUgdW5pb24gb2YgdGhlIGJvdW5kcyBmcm9tIGVhY2ggYmluIHRvIHRoZSBsYXN0XG5jb25zdCBiaW5Db3VudHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IEludDMyQXJyYXkoIEJJTl9DT1VOVCApO1xuY29uc3QgYmluQm91bmRzID0gLyogQF9fUFVSRV9fICovIG5ldyBGbG9hdDMyQXJyYXkoIEJJTl9DT1VOVCAqIDYgKTtcbmNvbnN0IGJpblJpZ2h0Qm91bmRzID0gLyogQF9fUFVSRV9fICovIG5ldyBGbG9hdDMyQXJyYXkoIEJJTl9DT1VOVCAqIDYgKTtcbmNvbnN0IGxlZnRCb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IEZsb2F0MzJBcnJheSggNiApO1xuY29uc3QgcmlnaHRCb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IEZsb2F0MzJBcnJheSggNiApO1xuXG4vLyB0aGUgcHJpbWl0aXZlcyBvZiBhIHNtYWxsIG5vZGUgb3JkZXJlZCBhbG9uZyBhbiBheGlzLCBhbmQgdGhlIGJvdW5kcyBvZiB0aGUgdGFpbCBmcm9tIGVhY2ggcG9zaXRpb25cbmNvbnN0IHN3ZWVwT3JkZXIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEludDMyQXJyYXkoIFNXRUVQX0NPVU5UICk7XG5jb25zdCBzd2VlcFJpZ2h0Qm91bmRzID0gLyogQF9fUFVSRV9fICovIG5ldyBGbG9hdDMyQXJyYXkoIFNXRUVQX0NPVU5UICogNiApO1xuXG4vLyBleHBhbmRzIHRoZSBib3VuZHMgc3RvcmVkIGF0IFwib2Zmc2V0XCIgaW4gXCJib3VuZHNcIiBieSB0aGUgcHJpbWl0aXZlIGF0IFwic3RhcnRJbmRleFwiXG5mdW5jdGlvbiBleHBhbmRCb3VuZHNBdCggc3RhcnRJbmRleCwgcHJpbWl0aXZlQm91bmRzLCBib3VuZHMsIG9mZnNldCApIHtcblxuXHRmb3IgKCBsZXQgZCA9IDA7IGQgPCAzOyBkICsrICkge1xuXG5cdFx0Y29uc3QgY2VudGVyID0gcHJpbWl0aXZlQm91bmRzWyBzdGFydEluZGV4ICsgMiAqIGQgXTtcblx0XHRjb25zdCBoYWxmID0gcHJpbWl0aXZlQm91bmRzWyBzdGFydEluZGV4ICsgMiAqIGQgKyAxIF07XG5cdFx0Y29uc3QgbWluID0gY2VudGVyIC0gaGFsZjtcblx0XHRjb25zdCBtYXggPSBjZW50ZXIgKyBoYWxmO1xuXHRcdGlmICggbWluIDwgYm91bmRzWyBvZmZzZXQgKyBkIF0gKSBib3VuZHNbIG9mZnNldCArIGQgXSA9IG1pbjtcblx0XHRpZiAoIG1heCA+IGJvdW5kc1sgb2Zmc2V0ICsgZCArIDMgXSApIGJvdW5kc1sgb2Zmc2V0ICsgZCArIDMgXSA9IG1heDtcblxuXHR9XG5cbn1cblxuZnVuY3Rpb24gY29tcHV0ZVN1cmZhY2VBcmVhQXQoIGFycmF5LCBvZmZzZXQgKSB7XG5cblx0Y29uc3QgZDAgPSBhcnJheVsgb2Zmc2V0ICsgMyBdIC0gYXJyYXlbIG9mZnNldCBdO1xuXHRjb25zdCBkMSA9IGFycmF5WyBvZmZzZXQgKyA0IF0gLSBhcnJheVsgb2Zmc2V0ICsgMSBdO1xuXHRjb25zdCBkMiA9IGFycmF5WyBvZmZzZXQgKyA1IF0gLSBhcnJheVsgb2Zmc2V0ICsgMiBdO1xuXG5cdHJldHVybiAyICogKCBkMCAqIGQxICsgZDEgKiBkMiArIGQyICogZDAgKTtcblxufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0T3B0aW1hbFNwbGl0KCBub2RlQm91bmRpbmdEYXRhLCBjZW50cm9pZEJvdW5kaW5nRGF0YSwgcHJpbWl0aXZlQm91bmRzLCBvZmZzZXQsIGNvdW50LCBzdHJhdGVneSApIHtcblxuXHRsZXQgYXhpcyA9IC0gMTtcblx0bGV0IHBvcyA9IDA7XG5cblx0Ly8gQ2VudGVyXG5cdGlmICggc3RyYXRlZ3kgPT09IENFTlRFUiApIHtcblxuXHRcdGF4aXMgPSBnZXRMb25nZXN0RWRnZUluZGV4KCBjZW50cm9pZEJvdW5kaW5nRGF0YSApO1xuXHRcdGlmICggYXhpcyAhPT0gLSAxICkge1xuXG5cdFx0XHRwb3MgPSAoIGNlbnRyb2lkQm91bmRpbmdEYXRhWyBheGlzIF0gKyBjZW50cm9pZEJvdW5kaW5nRGF0YVsgYXhpcyArIDMgXSApIC8gMjtcblxuXHRcdH1cblxuXHR9IGVsc2UgaWYgKCBzdHJhdGVneSA9PT0gQVZFUkFHRSApIHtcblxuXHRcdGF4aXMgPSBnZXRMb25nZXN0RWRnZUluZGV4KCBub2RlQm91bmRpbmdEYXRhICk7XG5cdFx0aWYgKCBheGlzICE9PSAtIDEgKSB7XG5cblx0XHRcdHBvcyA9IGdldEF2ZXJhZ2UoIHByaW1pdGl2ZUJvdW5kcywgb2Zmc2V0LCBjb3VudCwgYXhpcyApO1xuXG5cdFx0fVxuXG5cdH0gZWxzZSBpZiAoIHN0cmF0ZWd5ID09PSBTQUggKSB7XG5cblx0XHRjb25zdCByb290U3VyZmFjZUFyZWEgPSBjb21wdXRlU3VyZmFjZUFyZWEoIG5vZGVCb3VuZGluZ0RhdGEgKTtcblx0XHRsZXQgYmVzdENvc3QgPSBQUklNSVRJVkVfSU5URVJTRUNUX0NPU1QgKiBjb3VudDtcblxuXHRcdC8vIGl0ZXJhdGUgb3ZlciBhbGwgYXhlc1xuXHRcdGNvbnN0IGJvdW5kc09mZnNldCA9IHByaW1pdGl2ZUJvdW5kcy5vZmZzZXQgfHwgMDtcblx0XHRjb25zdCBjU3RhcnQgPSAoIG9mZnNldCAtIGJvdW5kc09mZnNldCApICogNjtcblx0XHRjb25zdCBjRW5kID0gKCBvZmZzZXQgKyBjb3VudCAtIGJvdW5kc09mZnNldCApICogNjtcblx0XHRmb3IgKCBsZXQgYSA9IDA7IGEgPCAzOyBhICsrICkge1xuXG5cdFx0XHRjb25zdCBheGlzTGVmdCA9IGNlbnRyb2lkQm91bmRpbmdEYXRhWyBhIF07XG5cdFx0XHRjb25zdCBheGlzUmlnaHQgPSBjZW50cm9pZEJvdW5kaW5nRGF0YVsgYSArIDMgXTtcblx0XHRcdGNvbnN0IGF4aXNMZW5ndGggPSBheGlzUmlnaHQgLSBheGlzTGVmdDtcblx0XHRcdGNvbnN0IGJpbldpZHRoID0gYXhpc0xlbmd0aCAvIEJJTl9DT1VOVDtcblxuXHRcdFx0Ly8gSWYgd2UgaGF2ZSBmZXdlciBwcmltaXRpdmVzIHRoYW4gd2UncmUgcGxhbm5pbmcgdG8gc3BsaXQgdGhlbiBqdXN0IGNoZWNrIGFsbFxuXHRcdFx0Ly8gdGhlIHByaW1pdGl2ZSBwb3NpdGlvbnMgYmVjYXVzZSBpdCB3aWxsIGJlIGZhc3Rlci5cblx0XHRcdGlmICggY291bnQgPCBTV0VFUF9DT1VOVCApIHtcblxuXHRcdFx0XHQvLyBvcmRlciB0aGUgcHJpbWl0aXZlcyBieSBjZW50ZXIgYWxvbmcgdGhlIGF4aXNcblx0XHRcdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgY291bnQ7IGkgKysgKSB7XG5cblx0XHRcdFx0XHRjb25zdCBjID0gY1N0YXJ0ICsgaSAqIDY7XG5cdFx0XHRcdFx0Y29uc3QgY2VudGVyID0gcHJpbWl0aXZlQm91bmRzWyBjICsgMiAqIGEgXTtcblx0XHRcdFx0XHRsZXQgaiA9IGk7XG5cdFx0XHRcdFx0d2hpbGUgKCBqID4gMCAmJiBwcmltaXRpdmVCb3VuZHNbIHN3ZWVwT3JkZXJbIGogLSAxIF0gKyAyICogYSBdID4gY2VudGVyICkge1xuXG5cdFx0XHRcdFx0XHRzd2VlcE9yZGVyWyBqIF0gPSBzd2VlcE9yZGVyWyBqIC0gMSBdO1xuXHRcdFx0XHRcdFx0aiAtLTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdHN3ZWVwT3JkZXJbIGogXSA9IGM7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdC8vIHRoZSBib3VuZHMgb2YgdGhlIHByaW1pdGl2ZXMgZnJvbSBlYWNoIHBvc2l0aW9uIHRvIHRoZSBlbmRcblx0XHRcdFx0Zm9yICggbGV0IGQgPSAwOyBkIDwgMzsgZCArKyApIHtcblxuXHRcdFx0XHRcdGxlZnRCb3VuZHNbIGQgXSA9IEluZmluaXR5O1xuXHRcdFx0XHRcdGxlZnRCb3VuZHNbIGQgKyAzIF0gPSAtIEluZmluaXR5O1xuXHRcdFx0XHRcdHJpZ2h0Qm91bmRzWyBkIF0gPSBJbmZpbml0eTtcblx0XHRcdFx0XHRyaWdodEJvdW5kc1sgZCArIDMgXSA9IC0gSW5maW5pdHk7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdGZvciAoIGxldCBpID0gY291bnQgLSAxOyBpID49IDA7IGkgLS0gKSB7XG5cblx0XHRcdFx0XHRleHBhbmRCeVByaW1pdGl2ZUJvdW5kcyggc3dlZXBPcmRlclsgaSBdLCBwcmltaXRpdmVCb3VuZHMsIHJpZ2h0Qm91bmRzICk7XG5cdFx0XHRcdFx0c3dlZXBSaWdodEJvdW5kcy5zZXQoIHJpZ2h0Qm91bmRzLCBpICogNiApO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHQvLyBzd2VlcCB0aGUgc3BsaXRzIGJldHdlZW4gY29uc2VjdXRpdmUgY2VudGVycywgZ3Jvd2luZyB0aGUgbGVmdCBib3VuZHMgYXMgd2UgZ29cblx0XHRcdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgY291bnQgLSAxOyBpICsrICkge1xuXG5cdFx0XHRcdFx0ZXhwYW5kQnlQcmltaXRpdmVCb3VuZHMoIHN3ZWVwT3JkZXJbIGkgXSwgcHJpbWl0aXZlQm91bmRzLCBsZWZ0Qm91bmRzICk7XG5cblx0XHRcdFx0XHQvLyBhIHByaW1pdGl2ZSB3aG9zZSBjZW50ZXIgbGllcyBvbiB0aGUgc3BsaXQgcGxhbmUgaXMgY29uc2lkZXJlZCB0byBiZSBvbiB0aGUgcmlnaHRcblx0XHRcdFx0XHQvLyBzaWRlLCBzbyBlcXVhbCBjZW50ZXJzIGNhbm5vdCBiZSBzcGxpdCBhcGFydFxuXHRcdFx0XHRcdGNvbnN0IGNhbmRpZGF0ZSA9IHByaW1pdGl2ZUJvdW5kc1sgc3dlZXBPcmRlclsgaSArIDEgXSArIDIgKiBhIF07XG5cdFx0XHRcdFx0aWYgKCBwcmltaXRpdmVCb3VuZHNbIHN3ZWVwT3JkZXJbIGkgXSArIDIgKiBhIF0gPT09IGNhbmRpZGF0ZSApIHtcblxuXHRcdFx0XHRcdFx0Y29udGludWU7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHQvLyBjaGVjayB0aGUgY29zdCBvZiB0aGlzIHNwbGl0XG5cdFx0XHRcdFx0Y29uc3QgbGVmdENvdW50ID0gaSArIDE7XG5cdFx0XHRcdFx0Y29uc3QgcmlnaHRDb3VudCA9IGNvdW50IC0gbGVmdENvdW50O1xuXHRcdFx0XHRcdGNvbnN0IGxlZnRQcm9iID0gY29tcHV0ZVN1cmZhY2VBcmVhKCBsZWZ0Qm91bmRzICkgLyByb290U3VyZmFjZUFyZWE7XG5cdFx0XHRcdFx0Y29uc3QgcmlnaHRQcm9iID0gY29tcHV0ZVN1cmZhY2VBcmVhQXQoIHN3ZWVwUmlnaHRCb3VuZHMsIGxlZnRDb3VudCAqIDYgKSAvIHJvb3RTdXJmYWNlQXJlYTtcblx0XHRcdFx0XHRjb25zdCBjb3N0ID0gVFJBVkVSU0FMX0NPU1QgKyBQUklNSVRJVkVfSU5URVJTRUNUX0NPU1QgKiAoXG5cdFx0XHRcdFx0XHRsZWZ0UHJvYiAqIGxlZnRDb3VudCArIHJpZ2h0UHJvYiAqIHJpZ2h0Q291bnRcblx0XHRcdFx0XHQpO1xuXG5cdFx0XHRcdFx0aWYgKCBjb3N0IDwgYmVzdENvc3QgKSB7XG5cblx0XHRcdFx0XHRcdGF4aXMgPSBhO1xuXHRcdFx0XHRcdFx0YmVzdENvc3QgPSBjb3N0O1xuXHRcdFx0XHRcdFx0cG9zID0gY2FuZGlkYXRlO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHQvLyByZXNldCB0aGUgYmluc1xuXHRcdFx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCBCSU5fQ09VTlQ7IGkgKysgKSB7XG5cblx0XHRcdFx0XHRiaW5Db3VudHNbIGkgXSA9IDA7XG5cdFx0XHRcdFx0Zm9yICggbGV0IGQgPSAwOyBkIDwgMzsgZCArKyApIHtcblxuXHRcdFx0XHRcdFx0YmluQm91bmRzWyBpICogNiArIGQgXSA9IEluZmluaXR5O1xuXHRcdFx0XHRcdFx0YmluQm91bmRzWyBpICogNiArIGQgKyAzIF0gPSAtIEluZmluaXR5O1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHQvLyBpdGVyYXRlIG92ZXIgYWxsIGNlbnRlciBwb3NpdGlvbnNcblx0XHRcdFx0Zm9yICggbGV0IGMgPSBjU3RhcnQ7IGMgPCBjRW5kOyBjICs9IDYgKSB7XG5cblx0XHRcdFx0XHRjb25zdCB0cmlDZW50ZXIgPSBwcmltaXRpdmVCb3VuZHNbIGMgKyAyICogYSBdO1xuXHRcdFx0XHRcdGNvbnN0IHJlbGF0aXZlQ2VudGVyID0gdHJpQ2VudGVyIC0gYXhpc0xlZnQ7XG5cblx0XHRcdFx0XHQvLyBpbiB0aGUgcGFydGl0aW9uIGZ1bmN0aW9uIGlmIHRoZSBjZW50cm9pZCBsaWVzIG9uIHRoZSBzcGxpdCBwbGFuZSB0aGVuIGl0IGlzXG5cdFx0XHRcdFx0Ly8gY29uc2lkZXJlZCB0byBiZSBvbiB0aGUgcmlnaHQgc2lkZSBvZiB0aGUgc3BsaXRcblx0XHRcdFx0XHRsZXQgYmluSW5kZXggPSB+IH4gKCByZWxhdGl2ZUNlbnRlciAvIGJpbldpZHRoICk7XG5cdFx0XHRcdFx0aWYgKCBiaW5JbmRleCA+PSBCSU5fQ09VTlQgKSBiaW5JbmRleCA9IEJJTl9DT1VOVCAtIDE7XG5cblx0XHRcdFx0XHRiaW5Db3VudHNbIGJpbkluZGV4IF0gKys7XG5cdFx0XHRcdFx0ZXhwYW5kQm91bmRzQXQoIGMsIHByaW1pdGl2ZUJvdW5kcywgYmluQm91bmRzLCBiaW5JbmRleCAqIDYgKTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdFx0Ly8gY2FjaGUgdGhlIHVuaW9uZWQgYm91bmRzIGZyb20gcmlnaHQgdG8gbGVmdCBzbyB3ZSBkb24ndCBoYXZlIHRvIHJlZ2VuZXJhdGUgdGhlbSBlYWNoIHRpbWVcblx0XHRcdFx0Y29uc3QgbGFzdCA9ICggQklOX0NPVU5UIC0gMSApICogNjtcblx0XHRcdFx0Zm9yICggbGV0IGQgPSAwOyBkIDwgNjsgZCArKyApIHtcblxuXHRcdFx0XHRcdGJpblJpZ2h0Qm91bmRzWyBsYXN0ICsgZCBdID0gYmluQm91bmRzWyBsYXN0ICsgZCBdO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHRmb3IgKCBsZXQgaSA9IEJJTl9DT1VOVCAtIDI7IGkgPj0gMDsgaSAtLSApIHtcblxuXHRcdFx0XHRcdGNvbnN0IG8gPSBpICogNjtcblx0XHRcdFx0XHRjb25zdCBuZXh0ID0gbyArIDY7XG5cdFx0XHRcdFx0Zm9yICggbGV0IGQgPSAwOyBkIDwgMzsgZCArKyApIHtcblxuXHRcdFx0XHRcdFx0YmluUmlnaHRCb3VuZHNbIG8gKyBkIF0gPSBNYXRoLm1pbiggYmluQm91bmRzWyBvICsgZCBdLCBiaW5SaWdodEJvdW5kc1sgbmV4dCArIGQgXSApO1xuXHRcdFx0XHRcdFx0YmluUmlnaHRCb3VuZHNbIG8gKyBkICsgMyBdID0gTWF0aC5tYXgoIGJpbkJvdW5kc1sgbyArIGQgKyAzIF0sIGJpblJpZ2h0Qm91bmRzWyBuZXh0ICsgZCArIDMgXSApO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHRsZXQgbGVmdENvdW50ID0gMDtcblx0XHRcdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgQklOX0NPVU5UIC0gMTsgaSArKyApIHtcblxuXHRcdFx0XHRcdGNvbnN0IG8gPSBpICogNjtcblx0XHRcdFx0XHRjb25zdCBiaW5Db3VudCA9IGJpbkNvdW50c1sgaSBdO1xuXG5cdFx0XHRcdFx0Ly8gZG9uJ3QgZG8gYW55dGhpbmcgd2l0aCB0aGUgYm91bmRzIGlmIHRoZSBuZXcgYm91bmRzIGhhdmUgbm8gcHJpbWl0aXZlc1xuXHRcdFx0XHRcdGlmICggYmluQ291bnQgIT09IDAgKSB7XG5cblx0XHRcdFx0XHRcdGZvciAoIGxldCBkID0gMDsgZCA8IDM7IGQgKysgKSB7XG5cblx0XHRcdFx0XHRcdFx0aWYgKCBsZWZ0Q291bnQgPT09IDAgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRsZWZ0Qm91bmRzWyBkIF0gPSBiaW5Cb3VuZHNbIG8gKyBkIF07XG5cdFx0XHRcdFx0XHRcdFx0bGVmdEJvdW5kc1sgZCArIDMgXSA9IGJpbkJvdW5kc1sgbyArIGQgKyAzIF07XG5cblx0XHRcdFx0XHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRcdFx0XHRcdGxlZnRCb3VuZHNbIGQgXSA9IE1hdGgubWluKCBsZWZ0Qm91bmRzWyBkIF0sIGJpbkJvdW5kc1sgbyArIGQgXSApO1xuXHRcdFx0XHRcdFx0XHRcdGxlZnRCb3VuZHNbIGQgKyAzIF0gPSBNYXRoLm1heCggbGVmdEJvdW5kc1sgZCArIDMgXSwgYmluQm91bmRzWyBvICsgZCArIDMgXSApO1xuXG5cdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0bGVmdENvdW50ICs9IGJpbkNvdW50O1xuXG5cdFx0XHRcdFx0Ly8gY2hlY2sgdGhlIGNvc3Qgb2YgdGhpcyBzcGxpdFxuXHRcdFx0XHRcdGxldCBsZWZ0UHJvYiA9IDA7XG5cdFx0XHRcdFx0bGV0IHJpZ2h0UHJvYiA9IDA7XG5cblx0XHRcdFx0XHRpZiAoIGxlZnRDb3VudCAhPT0gMCApIHtcblxuXHRcdFx0XHRcdFx0bGVmdFByb2IgPSBjb21wdXRlU3VyZmFjZUFyZWEoIGxlZnRCb3VuZHMgKSAvIHJvb3RTdXJmYWNlQXJlYTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdGNvbnN0IHJpZ2h0Q291bnQgPSBjb3VudCAtIGxlZnRDb3VudDtcblx0XHRcdFx0XHRpZiAoIHJpZ2h0Q291bnQgIT09IDAgKSB7XG5cblx0XHRcdFx0XHRcdHJpZ2h0UHJvYiA9IGNvbXB1dGVTdXJmYWNlQXJlYUF0KCBiaW5SaWdodEJvdW5kcywgbyArIDYgKSAvIHJvb3RTdXJmYWNlQXJlYTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdGNvbnN0IGNvc3QgPSBUUkFWRVJTQUxfQ09TVCArIFBSSU1JVElWRV9JTlRFUlNFQ1RfQ09TVCAqIChcblx0XHRcdFx0XHRcdGxlZnRQcm9iICogbGVmdENvdW50ICsgcmlnaHRQcm9iICogcmlnaHRDb3VudFxuXHRcdFx0XHRcdCk7XG5cblx0XHRcdFx0XHRpZiAoIGNvc3QgPCBiZXN0Q29zdCApIHtcblxuXHRcdFx0XHRcdFx0YXhpcyA9IGE7XG5cdFx0XHRcdFx0XHRiZXN0Q29zdCA9IGNvc3Q7XG5cdFx0XHRcdFx0XHRwb3MgPSBheGlzTGVmdCArIGJpbldpZHRoICsgaSAqIGJpbldpZHRoO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdH0gZWxzZSB7XG5cblx0XHRjb25zb2xlLndhcm4oIGBCVkg6IEludmFsaWQgYnVpbGQgc3RyYXRlZ3kgdmFsdWUgJHsgc3RyYXRlZ3kgfSB1c2VkLmAgKTtcblxuXHR9XG5cblx0cmV0dXJuIHsgYXhpcywgcG9zIH07XG5cbn1cblxuLy8gcmV0dXJucyB0aGUgYXZlcmFnZSBjb29yZGluYXRlIG9uIHRoZSBzcGVjaWZpZWQgYXhpcyBvZiBhbGwgdGhlIHByb3ZpZGVkIHByaW1pdGl2ZXNcbmZ1bmN0aW9uIGdldEF2ZXJhZ2UoIHByaW1pdGl2ZUJvdW5kcywgb2Zmc2V0LCBjb3VudCwgYXhpcyApIHtcblxuXHRsZXQgYXZnID0gMDtcblx0Y29uc3QgYm91bmRzT2Zmc2V0ID0gcHJpbWl0aXZlQm91bmRzLm9mZnNldDtcblx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGVuZCA9IG9mZnNldCArIGNvdW50OyBpIDwgZW5kOyBpICsrICkge1xuXG5cdFx0YXZnICs9IHByaW1pdGl2ZUJvdW5kc1sgKCBpIC0gYm91bmRzT2Zmc2V0ICkgKiA2ICsgYXhpcyAqIDIgXTtcblxuXHR9XG5cblx0cmV0dXJuIGF2ZyAvIGNvdW50O1xuXG59XG4iLCAiLy8gcmVvcmRlcnMgdGhlIHBhcnRpdGlvbiBidWZmZXIgc3VjaCB0aGF0IGZvciBgY291bnRgIGVsZW1lbnRzIGFmdGVyIGBvZmZzZXRgLCBlbGVtZW50cyBvbiB0aGUgbGVmdCBzaWRlIG9mIHRoZSBzcGxpdFxuLy8gd2lsbCBiZSBvbiB0aGUgbGVmdCBhbmQgZWxlbWVudHMgb24gdGhlIHJpZ2h0IHNpZGUgb2YgdGhlIHNwbGl0IHdpbGwgYmUgb24gdGhlIHJpZ2h0LiByZXR1cm5zIHRoZSBpbmRleFxuLy8gb2YgdGhlIGZpcnN0IGVsZW1lbnQgb24gdGhlIHJpZ2h0IHNpZGUsIG9yIG9mZnNldCArIGNvdW50IGlmIHRoZXJlIGFyZSBubyBlbGVtZW50cyBvbiB0aGUgcmlnaHQgc2lkZS5cbmV4cG9ydCBmdW5jdGlvbiBwYXJ0aXRpb24oIGJ1ZmZlciwgc3RyaWRlLCBwcmltaXRpdmVCb3VuZHMsIG9mZnNldCwgY291bnQsIHNwbGl0ICkge1xuXG5cdGxldCBsZWZ0ID0gb2Zmc2V0O1xuXHRsZXQgcmlnaHQgPSBvZmZzZXQgKyBjb3VudCAtIDE7XG5cdGNvbnN0IHBvcyA9IHNwbGl0LnBvcztcblx0Y29uc3QgYXhpc09mZnNldCA9IHNwbGl0LmF4aXMgKiAyO1xuXHRjb25zdCBib3VuZHNPZmZzZXQgPSBwcmltaXRpdmVCb3VuZHMub2Zmc2V0IHx8IDA7XG5cblx0Ly8gaG9hcmUgcGFydGl0aW9uaW5nLCBzZWUgZS5nLiBodHRwczovL2VuLndpa2lwZWRpYS5vcmcvd2lraS9RdWlja3NvcnQjSG9hcmVfcGFydGl0aW9uX3NjaGVtZVxuXHR3aGlsZSAoIHRydWUgKSB7XG5cblx0XHR3aGlsZSAoIGxlZnQgPD0gcmlnaHQgJiYgcHJpbWl0aXZlQm91bmRzWyAoIGxlZnQgLSBib3VuZHNPZmZzZXQgKSAqIDYgKyBheGlzT2Zmc2V0IF0gPCBwb3MgKSB7XG5cblx0XHRcdGxlZnQgKys7XG5cblx0XHR9XG5cblx0XHQvLyBpZiBhIHByaW1pdGl2ZSBjZW50ZXIgbGllcyBvbiB0aGUgcGFydGl0aW9uIHBsYW5lIGl0IGlzIGNvbnNpZGVyZWQgdG8gYmUgb24gdGhlIHJpZ2h0IHNpZGVcblx0XHR3aGlsZSAoIGxlZnQgPD0gcmlnaHQgJiYgcHJpbWl0aXZlQm91bmRzWyAoIHJpZ2h0IC0gYm91bmRzT2Zmc2V0ICkgKiA2ICsgYXhpc09mZnNldCBdID49IHBvcyApIHtcblxuXHRcdFx0cmlnaHQgLS07XG5cblx0XHR9XG5cblx0XHRpZiAoIGxlZnQgPCByaWdodCApIHtcblxuXHRcdFx0Ly8gd2UgbmVlZCB0byBzd2FwIGFsbCBvZiB0aGUgaW5mb3JtYXRpb24gYXNzb2NpYXRlZCB3aXRoIHRoZSBwcmltaXRpdmVzIGF0IGluZGV4XG5cdFx0XHQvLyBsZWZ0IGFuZCByaWdodDsgdGhhdCdzIHRoZSBlbGVtZW50cyBpbiB0aGUgcGFydGl0aW9uIGJ1ZmZlciBhbmQgdGhlIGJvdW5kc1xuXHRcdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgc3RyaWRlOyBpICsrICkge1xuXG5cdFx0XHRcdGxldCB0MCA9IGJ1ZmZlclsgbGVmdCAqIHN0cmlkZSArIGkgXTtcblx0XHRcdFx0YnVmZmVyWyBsZWZ0ICogc3RyaWRlICsgaSBdID0gYnVmZmVyWyByaWdodCAqIHN0cmlkZSArIGkgXTtcblx0XHRcdFx0YnVmZmVyWyByaWdodCAqIHN0cmlkZSArIGkgXSA9IHQwO1xuXG5cdFx0XHR9XG5cblx0XHRcdC8vIHN3YXAgYm91bmRzXG5cdFx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCA2OyBpICsrICkge1xuXG5cdFx0XHRcdGNvbnN0IGwgPSBsZWZ0IC0gYm91bmRzT2Zmc2V0O1xuXHRcdFx0XHRjb25zdCByID0gcmlnaHQgLSBib3VuZHNPZmZzZXQ7XG5cdFx0XHRcdGNvbnN0IHRiID0gcHJpbWl0aXZlQm91bmRzWyBsICogNiArIGkgXTtcblx0XHRcdFx0cHJpbWl0aXZlQm91bmRzWyBsICogNiArIGkgXSA9IHByaW1pdGl2ZUJvdW5kc1sgciAqIDYgKyBpIF07XG5cdFx0XHRcdHByaW1pdGl2ZUJvdW5kc1sgciAqIDYgKyBpIF0gPSB0YjtcblxuXHRcdFx0fVxuXG5cdFx0XHRsZWZ0ICsrO1xuXHRcdFx0cmlnaHQgLS07XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRyZXR1cm4gbGVmdDtcblxuXHRcdH1cblxuXHR9XG5cbn1cbiIsICJpbXBvcnQgeyBnZXRCb3VuZHMgfSBmcm9tICcuL2NvbXB1dGVCb3VuZHNVdGlscy5qcyc7XG5pbXBvcnQgeyBnZXRPcHRpbWFsU3BsaXQgfSBmcm9tICcuL3NwbGl0VXRpbHMuanMnO1xuaW1wb3J0IHsgZ2V0TG9uZ2VzdEVkZ2VJbmRleCB9IGZyb20gJy4uLy4uL3V0aWxzL0FycmF5Qm94VXRpbGl0aWVzLmpzJztcbmltcG9ydCB7IEJZVEVTX1BFUl9OT0RFLCBVSU5UMzJfUEVSX05PREUsIElTX0xFQUZOT0RFX0ZMQUcgfSBmcm9tICcuLi9Db25zdGFudHMuanMnO1xuaW1wb3J0IHsgcGFydGl0aW9uIH0gZnJvbSAnLi9zb3J0VXRpbHMuanMnO1xuXG5jb25zdCBNQVhfUE9JTlRFUiA9IE1hdGgucG93KCAyLCAzMiApO1xuXG4vLyB0aGUgYm91bmRzIGFuZCBjZW50cm9pZCBib3VuZHMgb2YgdGhlIG5vZGUgYWJvdXQgdG8gYmUgc3BsaXRcbmNvbnN0IF9ub2RlQm91bmRzID0gLyogQF9fUFVSRV9fICovIG5ldyBGbG9hdDMyQXJyYXkoIDYgKTtcbmNvbnN0IF9jZW50cm9pZEJvdW5kcyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgRmxvYXQzMkFycmF5KCA2ICk7XG5cbi8vIEJ1aWxkcyB0aGUgdHJlZSBvdmVyIHRoZSBnaXZlbiBwcmltaXRpdmUgcmFuZ2UgZGlyZWN0bHkgaW50byBhIHBhY2tlZCBub2RlIGJ1ZmZlciBhbmQgcmV0dXJuc1xuLy8gaXQgdHJpbW1lZCB0byB0aGUgbm9kZXMgd3JpdHRlbi4gTm9kZXMgYXJlIHdyaXR0ZW4gZGVwdGggZmlyc3QsIHNvIGEgbGVmdCBjaGlsZCBkaXJlY3RseSBmb2xsb3dzXG4vLyBpdHMgcGFyZW50IGFuZCB0aGUgcmlnaHQgY2hpbGQgaXMgc3RvcmVkIGFzIGEgcmVsYXRpdmUgbm9kZSBvZmZzZXQuXG4vL1xuLy8gcGFjayBzdHJ1Y3R1cmVcbi8vIGJvdW5kaW5nRGF0YSAgXHRcdFx0XHQ6IDYgZmxvYXQzMlxuLy8gcmlnaHQgLyBvZmZzZXQgXHRcdFx0XHQ6IDEgdWludDMyXG4vLyBzcGxpdEF4aXMgLyBpc0xlYWYgKyBjb3VudCBcdDogMSB1aW50MzIgLyAyIHVpbnQxNlxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkVHJlZSggYnZoLCBwcmltaXRpdmVCb3VuZHMsIG9mZnNldCwgY291bnQsIG9wdGlvbnMsIGxvYWRSYW5nZSApIHtcblxuXHQvLyBleHBhbmQgdmFyaWFibGVzXG5cdGNvbnN0IHtcblx0XHRtYXhEZXB0aCxcblx0XHR2ZXJib3NlLFxuXHRcdHRhcmdldExlYWZTaXplLFxuXHRcdF9zdHJpY3RMZWFmU2l6ZSA9IEluZmluaXR5LFxuXHRcdHN0cmF0ZWd5LFxuXHRcdG9uUHJvZ3Jlc3MsXG5cdFx0dXNlU2hhcmVkQXJyYXlCdWZmZXIgPSBmYWxzZSxcblx0fSA9IG9wdGlvbnM7XG5cblx0Y29uc3QgcGFydGl0aW9uQnVmZmVyID0gYnZoLnByaW1pdGl2ZUJ1ZmZlcjtcblx0Y29uc3QgcGFydGl0aW9uU3RyaWRlID0gYnZoLnByaW1pdGl2ZUJ1ZmZlclN0cmlkZTtcblxuXHQvLyBhIGJpbmFyeSB0cmVlIHdpdGggYXQgbGVhc3Qgb25lIHByaW1pdGl2ZSBwZXIgbGVhZiBoYXMgYXQgbW9zdCAybiAtIDEgbm9kZXMuIEdyb3VwIHJhbmdlcyB0aGF0XG5cdC8vIGRvbid0IGxpbmUgdXAgd2l0aCB0cmlhbmdsZXMgZ2l2ZSBhIGZyYWN0aW9uYWwgY291bnQuXG5cdGNvbnN0IEJ1ZmZlckNvbnN0cnVjdG9yID0gdXNlU2hhcmVkQXJyYXlCdWZmZXIgPyBTaGFyZWRBcnJheUJ1ZmZlciA6IEFycmF5QnVmZmVyO1xuXHRjb25zdCBidWZmZXIgPSBuZXcgQnVmZmVyQ29uc3RydWN0b3IoIEJZVEVTX1BFUl9OT0RFICogTWF0aC5tYXgoIDEsIDIgKiBNYXRoLmNlaWwoIGNvdW50ICkgLSAxICkgKTtcblx0Y29uc3QgZmxvYXQzMkFycmF5ID0gbmV3IEZsb2F0MzJBcnJheSggYnVmZmVyICk7XG5cdGNvbnN0IHVpbnQzMkFycmF5ID0gbmV3IFVpbnQzMkFycmF5KCBidWZmZXIgKTtcblx0Y29uc3QgdWludDE2QXJyYXkgPSBuZXcgVWludDE2QXJyYXkoIGJ1ZmZlciApO1xuXHRsZXQgbm9kZUNvdW50ID0gMDtcblx0bGV0IHJlYWNoZWRNYXhEZXB0aCA9IGZhbHNlO1xuXG5cdGdldEJvdW5kcyggcHJpbWl0aXZlQm91bmRzLCBvZmZzZXQsIGNvdW50LCBfbm9kZUJvdW5kcywgX2NlbnRyb2lkQm91bmRzICk7XG5cdHNwbGl0Tm9kZSggb2Zmc2V0LCBjb3VudCwgMCApO1xuXHRyZXR1cm4gYnVmZmVyLnNsaWNlKCAwLCBub2RlQ291bnQgKiBCWVRFU19QRVJfTk9ERSApO1xuXG5cdGZ1bmN0aW9uIHRyaWdnZXJQcm9ncmVzcyggcHJpbWl0aXZlc1Byb2Nlc3NlZCApIHtcblxuXHRcdGlmICggb25Qcm9ncmVzcyApIHtcblxuXHRcdFx0b25Qcm9ncmVzcyggKCBwcmltaXRpdmVzUHJvY2Vzc2VkIC0gbG9hZFJhbmdlLm9mZnNldCApIC8gbG9hZFJhbmdlLmNvdW50ICk7XG5cblx0XHR9XG5cblx0fVxuXG5cdGZ1bmN0aW9uIHdyaXRlTGVhZiggbm9kZTMyLCBvZmZzZXQsIGNvdW50ICkge1xuXG5cdFx0Y29uc3Qgbm9kZTE2ID0gbm9kZTMyICogMjtcblx0XHR1aW50MzJBcnJheVsgbm9kZTMyICsgNiBdID0gb2Zmc2V0O1xuXHRcdHVpbnQxNkFycmF5WyBub2RlMTYgKyAxNCBdID0gY291bnQ7XG5cdFx0dWludDE2QXJyYXlbIG5vZGUxNiArIDE1IF0gPSBJU19MRUFGTk9ERV9GTEFHO1xuXHRcdHRyaWdnZXJQcm9ncmVzcyggb2Zmc2V0ICsgY291bnQgKTtcblxuXHR9XG5cblx0Ly8gd3JpdGVzIHRoZSBub2RlIHdob3NlIGJvdW5kcyBhcmUgaW4gXCJfbm9kZUJvdW5kc1wiIGFuZCBlaXRoZXIgcmVjdXJzaXZlbHkgc3BsaXRzIGl0LCBjcmVhdGluZyBsZWZ0IGFuZCByaWdodFxuXHQvLyBzdWJ0cmVlcyBmb3IgaXQsIG9yIG1ha2VzIGl0IGEgbGVhZiBub2RlLCByZWNvcmRpbmcgdGhlIG9mZnNldCBhbmQgY291bnQgb2YgaXRzIHByaW1pdGl2ZXMuXG5cdGZ1bmN0aW9uIHNwbGl0Tm9kZSggb2Zmc2V0LCBjb3VudCwgZGVwdGggKSB7XG5cblx0XHRjb25zdCBub2RlSW5kZXggPSBub2RlQ291bnQgKys7XG5cdFx0Y29uc3Qgbm9kZTMyID0gbm9kZUluZGV4ICogVUlOVDMyX1BFUl9OT0RFO1xuXHRcdGZsb2F0MzJBcnJheS5zZXQoIF9ub2RlQm91bmRzLCBub2RlMzIgKTtcblxuXHRcdGlmICggISByZWFjaGVkTWF4RGVwdGggJiYgZGVwdGggPj0gbWF4RGVwdGggKSB7XG5cblx0XHRcdHJlYWNoZWRNYXhEZXB0aCA9IHRydWU7XG5cdFx0XHRpZiAoIHZlcmJvc2UgKSB7XG5cblx0XHRcdFx0Y29uc29sZS53YXJuKCBgQlZIOiBNYXggZGVwdGggb2YgJHsgbWF4RGVwdGggfSByZWFjaGVkIHdoZW4gZ2VuZXJhdGluZyBCVkguIENvbnNpZGVyIGluY3JlYXNpbmcgbWF4RGVwdGguYCApO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHQvLyBBIGhhcmQgZ3VhcmFudGVlIHRoYXQgbm8gbGVhZiBleGNlZWRzIFwiX3N0cmljdExlYWZTaXplXCIgcHJpbWl0aXZlcy4gV2hlbiB0aGlzIG5vZGUgaXMgb3ZlclxuXHRcdC8vIHRoYXQgbGltaXQgaXQgbXVzdCBrZWVwIHNwbGl0dGluZyByZWdhcmRsZXNzIG9mIHRoZSBoZXVyaXN0aWMuXG5cdFx0Y29uc3QgbXVzdFNwbGl0ID0gY291bnQgPiBfc3RyaWN0TGVhZlNpemU7XG5cblx0XHQvLyBlYXJseSBvdXQgaWYgd2UndmUgbWV0IG91ciBjYXBhY2l0eSAtIHVubGVzcyB0aGUgc3RyaWN0IGd1YXJhbnRlZSBzdGlsbCByZXF1aXJlcyBhIHNwbGl0XG5cdFx0aWYgKCAoIGNvdW50IDw9IHRhcmdldExlYWZTaXplICYmICEgbXVzdFNwbGl0ICkgfHwgZGVwdGggPj0gbWF4RGVwdGggKSB7XG5cblx0XHRcdHdyaXRlTGVhZiggbm9kZTMyLCBvZmZzZXQsIGNvdW50ICk7XG5cdFx0XHRyZXR1cm47XG5cblx0XHR9XG5cblx0XHQvLyBGaW5kIHdoZXJlIHRvIHNwbGl0IHRoZSB2b2x1bWVcblx0XHRjb25zdCBzcGxpdCA9IGdldE9wdGltYWxTcGxpdCggX25vZGVCb3VuZHMsIF9jZW50cm9pZEJvdW5kcywgcHJpbWl0aXZlQm91bmRzLCBvZmZzZXQsIGNvdW50LCBzdHJhdGVneSApO1xuXHRcdGxldCBzcGxpdE9mZnNldCA9IHNwbGl0LmF4aXMgPT09IC0gMSA/IC0gMSA6IHBhcnRpdGlvbiggcGFydGl0aW9uQnVmZmVyLCBwYXJ0aXRpb25TdHJpZGUsIHByaW1pdGl2ZUJvdW5kcywgb2Zmc2V0LCBjb3VudCwgc3BsaXQgKTtcblxuXHRcdC8vIElmIHRoZSBoZXVyaXN0aWMgY2FuJ3QgcHJvZHVjZSBhIHVzYWJsZSBzcGxpdCB0aGVuIG1ha2UgYSBsZWFmIHVubGVzcyB0aGUgc3RyaWN0IGd1YXJhbnRlZSByZXF1aXJlcyB0aGUgc3BsaXQgLVxuXHRcdC8vIGluIHdoaWNoIGNhc2UgZm9yY2UgYW4gYXJiaXRyYXJ5IG1lZGlhbiBzcGxpdC4gVGhlIGF4aXMgY29tZXMgZnJvbSB0aGUgbm9kZSBib3VuZHMgc28gcGFyYWxsZWwgYW5kIHNlcmlhbFxuXHRcdC8vIGJ1aWxkcyBwcm9kdWNlIGlkZW50aWNhbCB0cmVlcy5cblx0XHRpZiAoIHNwbGl0LmF4aXMgPT09IC0gMSB8fCBzcGxpdE9mZnNldCA9PT0gb2Zmc2V0IHx8IHNwbGl0T2Zmc2V0ID09PSBvZmZzZXQgKyBjb3VudCApIHtcblxuXHRcdFx0aWYgKCAhIG11c3RTcGxpdCApIHtcblxuXHRcdFx0XHR3cml0ZUxlYWYoIG5vZGUzMiwgb2Zmc2V0LCBjb3VudCApO1xuXHRcdFx0XHRyZXR1cm47XG5cblx0XHRcdH1cblxuXHRcdFx0c3BsaXQuYXhpcyA9IE1hdGgubWF4KCAwLCBnZXRMb25nZXN0RWRnZUluZGV4KCBfbm9kZUJvdW5kcyApICk7XG5cdFx0XHRzcGxpdE9mZnNldCA9IG9mZnNldCArIE1hdGgubWF4KCAxLCBNYXRoLmZsb29yKCBjb3VudCAvIDIgKSApO1xuXG5cdFx0fVxuXG5cdFx0dWludDMyQXJyYXlbIG5vZGUzMiArIDcgXSA9IHNwbGl0LmF4aXM7XG5cblx0XHQvLyB0aGUgbGVmdCBjaGlsZCBkaXJlY3RseSBmb2xsb3dzIHRoaXMgbm9kZVxuXHRcdGNvbnN0IGxlZnRDb3VudCA9IHNwbGl0T2Zmc2V0IC0gb2Zmc2V0O1xuXHRcdGdldEJvdW5kcyggcHJpbWl0aXZlQm91bmRzLCBvZmZzZXQsIGxlZnRDb3VudCwgX25vZGVCb3VuZHMsIF9jZW50cm9pZEJvdW5kcyApO1xuXHRcdHNwbGl0Tm9kZSggb2Zmc2V0LCBsZWZ0Q291bnQsIGRlcHRoICsgMSApO1xuXG5cdFx0Ly8gdGhlIHJpZ2h0IGNoaWxkIGZvbGxvd3MgdGhlIGxlZnQgc3VidHJlZSwgc3RvcmVkIGFzIGFuIG9mZnNldCByZWxhdGl2ZSB0byB0aGlzIG5vZGVcblx0XHRjb25zdCByZWxhdGl2ZVJpZ2h0SW5kZXggPSBub2RlQ291bnQgLSBub2RlSW5kZXg7XG5cdFx0aWYgKCByZWxhdGl2ZVJpZ2h0SW5kZXggPiBNQVhfUE9JTlRFUiApIHtcblxuXHRcdFx0dGhyb3cgbmV3IEVycm9yKCAnTWVzaEJWSDogQ2Fubm90IHN0b3JlIHJlbGF0aXZlIGNoaWxkIG5vZGUgb2Zmc2V0IGdyZWF0ZXIgdGhhbiAzMiBiaXRzLicgKTtcblxuXHRcdH1cblxuXHRcdHVpbnQzMkFycmF5WyBub2RlMzIgKyA2IF0gPSByZWxhdGl2ZVJpZ2h0SW5kZXg7XG5cblx0XHRjb25zdCByaWdodENvdW50ID0gY291bnQgLSBsZWZ0Q291bnQ7XG5cdFx0Z2V0Qm91bmRzKCBwcmltaXRpdmVCb3VuZHMsIHNwbGl0T2Zmc2V0LCByaWdodENvdW50LCBfbm9kZUJvdW5kcywgX2NlbnRyb2lkQm91bmRzICk7XG5cdFx0c3BsaXROb2RlKCBzcGxpdE9mZnNldCwgcmlnaHRDb3VudCwgZGVwdGggKyAxICk7XG5cblx0fVxuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFBhY2tlZFRyZWUoIGJ2aCwgb3B0aW9ucyApIHtcblxuXHQvLyBnZXQgdGhlIHJhbmdlIG9mIGJ1ZmZlciBkYXRhIHRvIGNvbnN0cnVjdCAvIGFycmFuZ2Vcblx0Y29uc3Qgcm9vdFJhbmdlcyA9IGJ2aC5nZXRSb290UmFuZ2VzKCBvcHRpb25zLnJhbmdlICk7XG5cdGNvbnN0IGZpcnN0UmFuZ2UgPSByb290UmFuZ2VzWyAwIF07XG5cdGNvbnN0IGxhc3RSYW5nZSA9IHJvb3RSYW5nZXNbIHJvb3RSYW5nZXMubGVuZ3RoIC0gMSBdO1xuXHRjb25zdCBmdWxsUmFuZ2UgPSB7XG5cdFx0b2Zmc2V0OiBmaXJzdFJhbmdlLm9mZnNldCxcblx0XHRjb3VudDogbGFzdFJhbmdlLm9mZnNldCArIGxhc3RSYW5nZS5jb3VudCAtIGZpcnN0UmFuZ2Uub2Zmc2V0LFxuXHR9O1xuXG5cdC8vIGNvbnN0cnVjdCB0aGUgcHJpbWl0aXZlIGJvdW5kcyBmb3Igc29ydGluZ1xuXHRjb25zdCBwcmltaXRpdmVCb3VuZHMgPSBuZXcgRmxvYXQzMkFycmF5KCA2ICogZnVsbFJhbmdlLmNvdW50ICk7XG5cdHByaW1pdGl2ZUJvdW5kcy5vZmZzZXQgPSBmdWxsUmFuZ2Uub2Zmc2V0O1xuXHRidmguY29tcHV0ZVByaW1pdGl2ZUJvdW5kcyggZnVsbFJhbmdlLm9mZnNldCwgZnVsbFJhbmdlLmNvdW50LCBwcmltaXRpdmVCb3VuZHMgKTtcblxuXHQvLyBCdWlsZCBCVkggcm9vdHNcblx0YnZoLl9yb290cyA9IHJvb3RSYW5nZXMubWFwKCByYW5nZSA9PiB7XG5cblx0XHRyZXR1cm4gYnVpbGRUcmVlKCBidmgsIHByaW1pdGl2ZUJvdW5kcywgcmFuZ2Uub2Zmc2V0LCByYW5nZS5jb3VudCwgb3B0aW9ucywgZnVsbFJhbmdlICk7XG5cblx0fSApO1xuXG59XG4iLCAiaW1wb3J0IHsgQm94MyB9IGZyb20gJ3RocmVlJztcbmltcG9ydCB7IENPTlRBSU5FRCwgVUlOVDMyX1BFUl9OT0RFIH0gZnJvbSAnLi4vQ29uc3RhbnRzLmpzJztcbmltcG9ydCB7IGFycmF5VG9Cb3ggfSBmcm9tICcuLi8uLi91dGlscy9BcnJheUJveFV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBQcmltaXRpdmVQb29sIH0gZnJvbSAnLi4vLi4vdXRpbHMvUHJpbWl0aXZlUG9vbC5qcyc7XG5pbXBvcnQgeyBDT1VOVCwgT0ZGU0VULCBMRUZUX05PREUsIFJJR0hUX05PREUsIElTX0xFQUYsIEJPVU5ESU5HX0RBVEFfSU5ERVggfSBmcm9tICcuLi91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMnO1xuaW1wb3J0IHsgQnVmZmVyU3RhY2sgfSBmcm9tICcuLi91dGlscy9CdWZmZXJTdGFjay5qcyc7XG5cbmxldCBfYm94MSwgX2JveDI7XG5jb25zdCBib3hTdGFjayA9IFtdO1xuY29uc3QgYm94UG9vbCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgUHJpbWl0aXZlUG9vbCggKCkgPT4gbmV3IEJveDMoKSApO1xuXG5leHBvcnQgZnVuY3Rpb24gc2hhcGVjYXN0KCBidmgsIHJvb3QsIGludGVyc2VjdHNCb3VuZHMsIGludGVyc2VjdHNSYW5nZSwgYm91bmRzVHJhdmVyc2VPcmRlciwgbm9kZU9mZnNldCApIHtcblxuXHQvLyBzZXR1cFxuXHRfYm94MSA9IGJveFBvb2wuZ2V0UHJpbWl0aXZlKCk7XG5cdF9ib3gyID0gYm94UG9vbC5nZXRQcmltaXRpdmUoKTtcblx0Ym94U3RhY2sucHVzaCggX2JveDEsIF9ib3gyICk7XG5cdEJ1ZmZlclN0YWNrLnNldEJ1ZmZlciggYnZoLl9yb290c1sgcm9vdCBdICk7XG5cblx0Y29uc3QgcmVzdWx0ID0gc2hhcGVjYXN0VHJhdmVyc2UoIDAsIGJ2aC5nZW9tZXRyeSwgaW50ZXJzZWN0c0JvdW5kcywgaW50ZXJzZWN0c1JhbmdlLCBib3VuZHNUcmF2ZXJzZU9yZGVyLCBub2RlT2Zmc2V0ICk7XG5cblx0Ly8gY2xlYW51cFxuXHRCdWZmZXJTdGFjay5jbGVhckJ1ZmZlcigpO1xuXHRib3hQb29sLnJlbGVhc2VQcmltaXRpdmUoIF9ib3gxICk7XG5cdGJveFBvb2wucmVsZWFzZVByaW1pdGl2ZSggX2JveDIgKTtcblx0Ym94U3RhY2sucG9wKCk7XG5cdGJveFN0YWNrLnBvcCgpO1xuXG5cdGNvbnN0IGxlbmd0aCA9IGJveFN0YWNrLmxlbmd0aDtcblx0aWYgKCBsZW5ndGggPiAwICkge1xuXG5cdFx0X2JveDIgPSBib3hTdGFja1sgbGVuZ3RoIC0gMSBdO1xuXHRcdF9ib3gxID0gYm94U3RhY2tbIGxlbmd0aCAtIDIgXTtcblxuXHR9XG5cblx0cmV0dXJuIHJlc3VsdDtcblxufVxuXG5mdW5jdGlvbiBzaGFwZWNhc3RUcmF2ZXJzZShcblx0bm9kZUluZGV4MzIsXG5cdGdlb21ldHJ5LFxuXHRpbnRlcnNlY3RzQm91bmRzRnVuYyxcblx0aW50ZXJzZWN0c1JhbmdlRnVuYyxcblx0bm9kZVNjb3JlRnVuYyA9IG51bGwsXG5cdG5vZGVJbmRleE9mZnNldCA9IDAsIC8vIG9mZnNldCBmb3IgdW5pcXVlIG5vZGUgaWRlbnRpZmllclxuXHRkZXB0aCA9IDBcbikge1xuXG5cdGNvbnN0IHsgZmxvYXQzMkFycmF5LCB1aW50MTZBcnJheSwgdWludDMyQXJyYXkgfSA9IEJ1ZmZlclN0YWNrO1xuXHRsZXQgbm9kZUluZGV4MTYgPSBub2RlSW5kZXgzMiAqIDI7XG5cblx0Y29uc3QgaXNMZWFmID0gSVNfTEVBRiggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cdGlmICggaXNMZWFmICkge1xuXG5cdFx0Y29uc3Qgb2Zmc2V0ID0gT0ZGU0VUKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRjb25zdCBjb3VudCA9IENPVU5UKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCBub2RlSW5kZXgzMiApLCBmbG9hdDMyQXJyYXksIF9ib3gxICk7XG5cdFx0cmV0dXJuIGludGVyc2VjdHNSYW5nZUZ1bmMoIG9mZnNldCwgY291bnQsIGZhbHNlLCBkZXB0aCwgbm9kZUluZGV4T2Zmc2V0ICsgbm9kZUluZGV4MzIgLyBVSU5UMzJfUEVSX05PREUsIF9ib3gxICk7XG5cblx0fSBlbHNlIHtcblxuXHRcdGNvbnN0IGxlZnQgPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0Y29uc3QgcmlnaHQgPSBSSUdIVF9OT0RFKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRsZXQgYzEgPSBsZWZ0O1xuXHRcdGxldCBjMiA9IHJpZ2h0O1xuXG5cdFx0bGV0IHNjb3JlMSwgc2NvcmUyO1xuXHRcdGxldCBib3gxLCBib3gyO1xuXHRcdGlmICggbm9kZVNjb3JlRnVuYyApIHtcblxuXHRcdFx0Ym94MSA9IF9ib3gxO1xuXHRcdFx0Ym94MiA9IF9ib3gyO1xuXG5cdFx0XHQvLyBib3VuZGluZyBkYXRhIGlzIG5vdCBvZmZzZXRcblx0XHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGMxICksIGZsb2F0MzJBcnJheSwgYm94MSApO1xuXHRcdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggYzIgKSwgZmxvYXQzMkFycmF5LCBib3gyICk7XG5cblx0XHRcdHNjb3JlMSA9IG5vZGVTY29yZUZ1bmMoIGJveDEgKTtcblx0XHRcdHNjb3JlMiA9IG5vZGVTY29yZUZ1bmMoIGJveDIgKTtcblxuXHRcdFx0aWYgKCBzY29yZTIgPCBzY29yZTEgKSB7XG5cblx0XHRcdFx0YzEgPSByaWdodDtcblx0XHRcdFx0YzIgPSBsZWZ0O1xuXG5cdFx0XHRcdGNvbnN0IHRlbXAgPSBzY29yZTE7XG5cdFx0XHRcdHNjb3JlMSA9IHNjb3JlMjtcblx0XHRcdFx0c2NvcmUyID0gdGVtcDtcblxuXHRcdFx0XHRib3gxID0gYm94Mjtcblx0XHRcdFx0Ly8gYm94MiBpcyBhbHdheXMgc2V0IGJlZm9yZSB1c2UgYmVsb3dcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0Ly8gQ2hlY2sgYm94IDEgaW50ZXJzZWN0aW9uXG5cdFx0aWYgKCAhIGJveDEgKSB7XG5cblx0XHRcdGJveDEgPSBfYm94MTtcblx0XHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGMxICksIGZsb2F0MzJBcnJheSwgYm94MSApO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgaXNDMUxlYWYgPSBJU19MRUFGKCBjMSAqIDIsIHVpbnQxNkFycmF5ICk7XG5cdFx0Y29uc3QgYzFJbnRlcnNlY3Rpb24gPSBpbnRlcnNlY3RzQm91bmRzRnVuYyggYm94MSwgaXNDMUxlYWYsIHNjb3JlMSwgZGVwdGggKyAxLCBub2RlSW5kZXhPZmZzZXQgKyBjMSAvIFVJTlQzMl9QRVJfTk9ERSApO1xuXG5cdFx0bGV0IGMxU3RvcFRyYXZlcnNhbDtcblx0XHRpZiAoIGMxSW50ZXJzZWN0aW9uID09PSBDT05UQUlORUQgKSB7XG5cblx0XHRcdGNvbnN0IG9mZnNldCA9IGdldExlZnRPZmZzZXQoIGMxICk7XG5cdFx0XHRjb25zdCBlbmQgPSBnZXRSaWdodEVuZE9mZnNldCggYzEgKTtcblx0XHRcdGNvbnN0IGNvdW50ID0gZW5kIC0gb2Zmc2V0O1xuXG5cdFx0XHRjMVN0b3BUcmF2ZXJzYWwgPSBpbnRlcnNlY3RzUmFuZ2VGdW5jKCBvZmZzZXQsIGNvdW50LCB0cnVlLCBkZXB0aCArIDEsIG5vZGVJbmRleE9mZnNldCArIGMxIC8gVUlOVDMyX1BFUl9OT0RFLCBib3gxICk7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRjMVN0b3BUcmF2ZXJzYWwgPVxuXHRcdFx0XHRjMUludGVyc2VjdGlvbiAmJlxuXHRcdFx0XHRzaGFwZWNhc3RUcmF2ZXJzZShcblx0XHRcdFx0XHRjMSxcblx0XHRcdFx0XHRnZW9tZXRyeSxcblx0XHRcdFx0XHRpbnRlcnNlY3RzQm91bmRzRnVuYyxcblx0XHRcdFx0XHRpbnRlcnNlY3RzUmFuZ2VGdW5jLFxuXHRcdFx0XHRcdG5vZGVTY29yZUZ1bmMsXG5cdFx0XHRcdFx0bm9kZUluZGV4T2Zmc2V0LFxuXHRcdFx0XHRcdGRlcHRoICsgMVxuXHRcdFx0XHQpO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCBjMVN0b3BUcmF2ZXJzYWwgKSByZXR1cm4gdHJ1ZTtcblxuXHRcdC8vIENoZWNrIGJveCAyIGludGVyc2VjdGlvblxuXHRcdC8vIGNhY2hlZCBib3gyIHdpbGwgaGF2ZSBiZWVuIG92ZXJ3cml0dGVuIGJ5IHByZXZpb3VzIHRyYXZlcnNhbFxuXHRcdGJveDIgPSBfYm94Mjtcblx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCBjMiApLCBmbG9hdDMyQXJyYXksIGJveDIgKTtcblxuXHRcdGNvbnN0IGlzQzJMZWFmID0gSVNfTEVBRiggYzIgKiAyLCB1aW50MTZBcnJheSApO1xuXHRcdGNvbnN0IGMySW50ZXJzZWN0aW9uID0gaW50ZXJzZWN0c0JvdW5kc0Z1bmMoIGJveDIsIGlzQzJMZWFmLCBzY29yZTIsIGRlcHRoICsgMSwgbm9kZUluZGV4T2Zmc2V0ICsgYzIgLyBVSU5UMzJfUEVSX05PREUgKTtcblxuXHRcdGxldCBjMlN0b3BUcmF2ZXJzYWw7XG5cdFx0aWYgKCBjMkludGVyc2VjdGlvbiA9PT0gQ09OVEFJTkVEICkge1xuXG5cdFx0XHRjb25zdCBvZmZzZXQgPSBnZXRMZWZ0T2Zmc2V0KCBjMiApO1xuXHRcdFx0Y29uc3QgZW5kID0gZ2V0UmlnaHRFbmRPZmZzZXQoIGMyICk7XG5cdFx0XHRjb25zdCBjb3VudCA9IGVuZCAtIG9mZnNldDtcblxuXHRcdFx0YzJTdG9wVHJhdmVyc2FsID0gaW50ZXJzZWN0c1JhbmdlRnVuYyggb2Zmc2V0LCBjb3VudCwgdHJ1ZSwgZGVwdGggKyAxLCBub2RlSW5kZXhPZmZzZXQgKyBjMiAvIFVJTlQzMl9QRVJfTk9ERSwgYm94MiApO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0YzJTdG9wVHJhdmVyc2FsID1cblx0XHRcdFx0YzJJbnRlcnNlY3Rpb24gJiZcblx0XHRcdFx0c2hhcGVjYXN0VHJhdmVyc2UoXG5cdFx0XHRcdFx0YzIsXG5cdFx0XHRcdFx0Z2VvbWV0cnksXG5cdFx0XHRcdFx0aW50ZXJzZWN0c0JvdW5kc0Z1bmMsXG5cdFx0XHRcdFx0aW50ZXJzZWN0c1JhbmdlRnVuYyxcblx0XHRcdFx0XHRub2RlU2NvcmVGdW5jLFxuXHRcdFx0XHRcdG5vZGVJbmRleE9mZnNldCxcblx0XHRcdFx0XHRkZXB0aCArIDFcblx0XHRcdFx0KTtcblxuXHRcdH1cblxuXHRcdGlmICggYzJTdG9wVHJhdmVyc2FsICkgcmV0dXJuIHRydWU7XG5cblx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHQvLyBEZWZpbmUgdGhlc2UgaW5zaWRlIHRoZSBmdW5jdGlvbiBzbyBpdCBoYXMgYWNjZXNzIHRvIHRoZSBsb2NhbCB2YXJpYWJsZXMgbmVlZGVkXG5cdFx0Ly8gd2hlbiBjb252ZXJ0aW5nIHRvIHRoZSBidWZmZXIgZXF1aXZhbGVudHNcblx0XHRmdW5jdGlvbiBnZXRMZWZ0T2Zmc2V0KCBub2RlSW5kZXgzMiApIHtcblxuXHRcdFx0Y29uc3QgeyB1aW50MTZBcnJheSwgdWludDMyQXJyYXkgfSA9IEJ1ZmZlclN0YWNrO1xuXHRcdFx0bGV0IG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXG5cdFx0XHQvLyB0cmF2ZXJzZSB1bnRpbCB3ZSBmaW5kIGEgbGVhZlxuXHRcdFx0d2hpbGUgKCAhIElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApICkge1xuXG5cdFx0XHRcdG5vZGVJbmRleDMyID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXHRcdFx0XHRub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblxuXHRcdFx0fVxuXG5cdFx0XHRyZXR1cm4gT0ZGU0VUKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblxuXHRcdH1cblxuXHRcdGZ1bmN0aW9uIGdldFJpZ2h0RW5kT2Zmc2V0KCBub2RlSW5kZXgzMiApIHtcblxuXHRcdFx0Y29uc3QgeyB1aW50MTZBcnJheSwgdWludDMyQXJyYXkgfSA9IEJ1ZmZlclN0YWNrO1xuXHRcdFx0bGV0IG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXG5cdFx0XHQvLyB0cmF2ZXJzZSB1bnRpbCB3ZSBmaW5kIGEgbGVhZlxuXHRcdFx0d2hpbGUgKCAhIElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApICkge1xuXG5cdFx0XHRcdC8vIGFkanVzdCBvZmZzZXQgdG8gcG9pbnQgdG8gdGhlIHJpZ2h0IG5vZGVcblx0XHRcdFx0bm9kZUluZGV4MzIgPSBSSUdIVF9OT0RFKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRcdFx0bm9kZUluZGV4MTYgPSBub2RlSW5kZXgzMiAqIDI7XG5cblx0XHRcdH1cblxuXHRcdFx0Ly8gcmV0dXJuIHRoZSBlbmQgb2Zmc2V0IG9mIHRoZSB0cmlhbmdsZSByYW5nZVxuXHRcdFx0cmV0dXJuIE9GRlNFVCggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICkgKyBDT1VOVCggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cblx0XHR9XG5cblx0fVxuXG59XG4iLCAiZXhwb3J0IGNsYXNzIFByaW1pdGl2ZVBvb2wge1xuXG5cdGNvbnN0cnVjdG9yKCBnZXROZXdQcmltaXRpdmUgKSB7XG5cblx0XHR0aGlzLl9nZXROZXdQcmltaXRpdmUgPSBnZXROZXdQcmltaXRpdmU7XG5cdFx0dGhpcy5fcHJpbWl0aXZlcyA9IFtdO1xuXG5cdH1cblxuXHRnZXRQcmltaXRpdmUoKSB7XG5cblx0XHRjb25zdCBwcmltaXRpdmVzID0gdGhpcy5fcHJpbWl0aXZlcztcblx0XHRpZiAoIHByaW1pdGl2ZXMubGVuZ3RoID09PSAwICkge1xuXG5cdFx0XHRyZXR1cm4gdGhpcy5fZ2V0TmV3UHJpbWl0aXZlKCk7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRyZXR1cm4gcHJpbWl0aXZlcy5wb3AoKTtcblxuXHRcdH1cblxuXHR9XG5cblx0cmVsZWFzZVByaW1pdGl2ZSggcHJpbWl0aXZlICkge1xuXG5cdFx0dGhpcy5fcHJpbWl0aXZlcy5wdXNoKCBwcmltaXRpdmUgKTtcblxuXHR9XG5cbn1cbiIsICJjbGFzcyBfQnVmZmVyU3RhY2sge1xuXG5cdGNvbnN0cnVjdG9yKCkge1xuXG5cdFx0dGhpcy5mbG9hdDMyQXJyYXkgPSBudWxsO1xuXHRcdHRoaXMudWludDE2QXJyYXkgPSBudWxsO1xuXHRcdHRoaXMudWludDMyQXJyYXkgPSBudWxsO1xuXG5cdFx0Y29uc3Qgc3RhY2sgPSBbXTtcblx0XHRsZXQgcHJldkJ1ZmZlciA9IG51bGw7XG5cdFx0dGhpcy5zZXRCdWZmZXIgPSBidWZmZXIgPT4ge1xuXG5cdFx0XHRpZiAoIHByZXZCdWZmZXIgKSB7XG5cblx0XHRcdFx0c3RhY2sucHVzaCggcHJldkJ1ZmZlciApO1xuXG5cdFx0XHR9XG5cblx0XHRcdHByZXZCdWZmZXIgPSBidWZmZXI7XG5cdFx0XHR0aGlzLmZsb2F0MzJBcnJheSA9IG5ldyBGbG9hdDMyQXJyYXkoIGJ1ZmZlciApO1xuXHRcdFx0dGhpcy51aW50MTZBcnJheSA9IG5ldyBVaW50MTZBcnJheSggYnVmZmVyICk7XG5cdFx0XHR0aGlzLnVpbnQzMkFycmF5ID0gbmV3IFVpbnQzMkFycmF5KCBidWZmZXIgKTtcblxuXHRcdH07XG5cblx0XHR0aGlzLmNsZWFyQnVmZmVyID0gKCkgPT4ge1xuXG5cdFx0XHRwcmV2QnVmZmVyID0gbnVsbDtcblx0XHRcdHRoaXMuZmxvYXQzMkFycmF5ID0gbnVsbDtcblx0XHRcdHRoaXMudWludDE2QXJyYXkgPSBudWxsO1xuXHRcdFx0dGhpcy51aW50MzJBcnJheSA9IG51bGw7XG5cblx0XHRcdGlmICggc3RhY2subGVuZ3RoICE9PSAwICkge1xuXG5cdFx0XHRcdHRoaXMuc2V0QnVmZmVyKCBzdGFjay5wb3AoKSApO1xuXG5cdFx0XHR9XG5cblx0XHR9O1xuXG5cdH1cblxufVxuXG5leHBvcnQgY29uc3QgQnVmZmVyU3RhY2sgPSAvKiBAX19QVVJFX18gKi8gbmV3IF9CdWZmZXJTdGFjaygpO1xuIiwgImltcG9ydCB7IEJveDMsIE1hdHJpeDQgfSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBCdWZmZXJTdGFjayB9IGZyb20gJy4uL3V0aWxzL0J1ZmZlclN0YWNrLmpzJztcbmltcG9ydCB7IEJPVU5ESU5HX0RBVEFfSU5ERVgsIENPVU5ULCBJU19MRUFGLCBMRUZUX05PREUsIE9GRlNFVCwgUklHSFRfTk9ERSB9IGZyb20gJy4uL3V0aWxzL25vZGVCdWZmZXJVdGlscy5qcyc7XG5pbXBvcnQgeyBhcnJheVRvQm94IH0gZnJvbSAnLi4vLi4vdXRpbHMvQXJyYXlCb3hVdGlsaXRpZXMuanMnO1xuaW1wb3J0IHsgUHJpbWl0aXZlUG9vbCB9IGZyb20gJy4uLy4uL3V0aWxzL1ByaW1pdGl2ZVBvb2wuanMnO1xuaW1wb3J0IHsgQllURVNfUEVSX05PREUsIFVJTlQzMl9QRVJfTk9ERSB9IGZyb20gJy4uL0NvbnN0YW50cy5qcyc7XG5cbmNvbnN0IF9idWZmZXJTdGFjazEgPSAvKiBAX19QVVJFX18gKi8gbmV3IEJ1ZmZlclN0YWNrLmNvbnN0cnVjdG9yKCk7XG5jb25zdCBfYnVmZmVyU3RhY2syID0gLyogQF9fUFVSRV9fICovIG5ldyBCdWZmZXJTdGFjay5jb25zdHJ1Y3RvcigpO1xuY29uc3QgX2JveFBvb2wgPSAvKiBAX19QVVJFX18gKi8gbmV3IFByaW1pdGl2ZVBvb2woICgpID0+IG5ldyBCb3gzKCkgKTtcbmNvbnN0IF9sZWZ0Qm94MSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgQm94MygpO1xuY29uc3QgX3JpZ2h0Qm94MSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgQm94MygpO1xuXG5jb25zdCBfbGVmdEJveDIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEJveDMoKTtcbmNvbnN0IF9yaWdodEJveDIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEJveDMoKTtcblxubGV0IF9hY3RpdmUgPSBmYWxzZTtcblxuZXhwb3J0IGZ1bmN0aW9uIGJ2aGNhc3QoIGJ2aCwgb3RoZXJCdmgsIG1hdHJpeFRvTG9jYWwsIGludGVyc2VjdHNSYW5nZXMgKSB7XG5cblx0aWYgKCBfYWN0aXZlICkge1xuXG5cdFx0dGhyb3cgbmV3IEVycm9yKCAnTWVzaEJWSDogUmVjdXJzaXZlIGNhbGxzIHRvIGJ2aGNhc3Qgbm90IHN1cHBvcnRlZC4nICk7XG5cblx0fVxuXG5cdF9hY3RpdmUgPSB0cnVlO1xuXG5cdGNvbnN0IHJvb3RzID0gYnZoLl9yb290cztcblx0Y29uc3Qgb3RoZXJSb290cyA9IG90aGVyQnZoLl9yb290cztcblx0bGV0IHJlc3VsdDtcblx0bGV0IG5vZGVPZmZzZXQxID0gMDtcblx0bGV0IG5vZGVPZmZzZXQyID0gMDtcblx0Y29uc3QgaW52TWF0ID0gbmV3IE1hdHJpeDQoKS5jb3B5KCBtYXRyaXhUb0xvY2FsICkuaW52ZXJ0KCk7XG5cblx0Ly8gaXRlcmF0ZSBvdmVyIHRoZSBmaXJzdCBzZXQgb2Ygcm9vdHNcblx0Zm9yICggbGV0IGkgPSAwLCBpbCA9IHJvb3RzLmxlbmd0aDsgaSA8IGlsOyBpICsrICkge1xuXG5cdFx0X2J1ZmZlclN0YWNrMS5zZXRCdWZmZXIoIHJvb3RzWyBpIF0gKTtcblx0XHRub2RlT2Zmc2V0MiA9IDA7XG5cblx0XHQvLyBwcmVwIHRoZSBpbml0aWFsIHJvb3QgYm94XG5cdFx0Y29uc3QgbG9jYWxCb3ggPSBfYm94UG9vbC5nZXRQcmltaXRpdmUoKTtcblx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCAwICksIF9idWZmZXJTdGFjazEuZmxvYXQzMkFycmF5LCBsb2NhbEJveCApO1xuXHRcdGxvY2FsQm94LmFwcGx5TWF0cml4NCggaW52TWF0ICk7XG5cblx0XHQvLyBpdGVyYXRlIG92ZXIgdGhlIHNlY29uZCBzZXQgb2Ygcm9vdHNcblx0XHRmb3IgKCBsZXQgaiA9IDAsIGpsID0gb3RoZXJSb290cy5sZW5ndGg7IGogPCBqbDsgaiArKyApIHtcblxuXHRcdFx0X2J1ZmZlclN0YWNrMi5zZXRCdWZmZXIoIG90aGVyUm9vdHNbIGogXSApO1xuXG5cdFx0XHRyZXN1bHQgPSBfdHJhdmVyc2UoXG5cdFx0XHRcdDAsIDAsIG1hdHJpeFRvTG9jYWwsIGludk1hdCwgaW50ZXJzZWN0c1Jhbmdlcyxcblx0XHRcdFx0bm9kZU9mZnNldDEsIG5vZGVPZmZzZXQyLCAwLCAwLFxuXHRcdFx0XHRsb2NhbEJveCxcblx0XHRcdCk7XG5cblx0XHRcdF9idWZmZXJTdGFjazIuY2xlYXJCdWZmZXIoKTtcblx0XHRcdG5vZGVPZmZzZXQyICs9IG90aGVyUm9vdHNbIGogXS5ieXRlTGVuZ3RoIC8gQllURVNfUEVSX05PREU7XG5cblx0XHRcdGlmICggcmVzdWx0ICkge1xuXG5cdFx0XHRcdGJyZWFrO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHQvLyByZWxlYXNlIHN0YWNrIGluZm9cblx0XHRfYm94UG9vbC5yZWxlYXNlUHJpbWl0aXZlKCBsb2NhbEJveCApO1xuXHRcdF9idWZmZXJTdGFjazEuY2xlYXJCdWZmZXIoKTtcblx0XHRub2RlT2Zmc2V0MSArPSByb290c1sgaSBdLmJ5dGVMZW5ndGggLyBCWVRFU19QRVJfTk9ERTtcblxuXHRcdGlmICggcmVzdWx0ICkge1xuXG5cdFx0XHRicmVhaztcblxuXHRcdH1cblxuXHR9XG5cblx0X2FjdGl2ZSA9IGZhbHNlO1xuXHRyZXR1cm4gcmVzdWx0O1xuXG59XG5cbmZ1bmN0aW9uIF90cmF2ZXJzZShcblx0bm9kZTFJbmRleDMyLFxuXHRub2RlMkluZGV4MzIsXG5cdG1hdHJpeDJ0bzEsXG5cdG1hdHJpeDF0bzIsXG5cdGludGVyc2VjdHNSYW5nZXNGdW5jLFxuXG5cdC8vIG9mZnNldHMgZm9yIGlkc1xuXHRub2RlMUluZGV4T2Zmc2V0ID0gMCxcblx0bm9kZTJJbmRleE9mZnNldCA9IDAsXG5cblx0Ly8gdHJlZSBkZXB0aFxuXHRkZXB0aDEgPSAwLFxuXHRkZXB0aDIgPSAwLFxuXG5cdGN1cnJCb3ggPSBudWxsLFxuXHRyZXZlcnNlZCA9IGZhbHNlLFxuXG4pIHtcblxuXHQvLyBnZXQgdGhlIGJ1ZmZlciBzdGFja3MgYXNzb2NpYXRlZCB3aXRoIHRoZSBjdXJyZW50IGluZGljZXNcblx0bGV0IGJ1ZmZlclN0YWNrMSwgYnVmZmVyU3RhY2syO1xuXHRpZiAoIHJldmVyc2VkICkge1xuXG5cdFx0YnVmZmVyU3RhY2sxID0gX2J1ZmZlclN0YWNrMjtcblx0XHRidWZmZXJTdGFjazIgPSBfYnVmZmVyU3RhY2sxO1xuXG5cdH0gZWxzZSB7XG5cblx0XHRidWZmZXJTdGFjazEgPSBfYnVmZmVyU3RhY2sxO1xuXHRcdGJ1ZmZlclN0YWNrMiA9IF9idWZmZXJTdGFjazI7XG5cblx0fVxuXG5cdC8vIGdldCB0aGUgbG9jYWwgaW5zdGFuY2VzIG9mIHRoZSB0eXBlZCBidWZmZXJzXG5cdGNvbnN0XG5cdFx0ZmxvYXQzMkFycmF5MSA9IGJ1ZmZlclN0YWNrMS5mbG9hdDMyQXJyYXksXG5cdFx0dWludDMyQXJyYXkxID0gYnVmZmVyU3RhY2sxLnVpbnQzMkFycmF5LFxuXHRcdHVpbnQxNkFycmF5MSA9IGJ1ZmZlclN0YWNrMS51aW50MTZBcnJheSxcblx0XHRmbG9hdDMyQXJyYXkyID0gYnVmZmVyU3RhY2syLmZsb2F0MzJBcnJheSxcblx0XHR1aW50MzJBcnJheTIgPSBidWZmZXJTdGFjazIudWludDMyQXJyYXksXG5cdFx0dWludDE2QXJyYXkyID0gYnVmZmVyU3RhY2syLnVpbnQxNkFycmF5O1xuXG5cdGNvbnN0IG5vZGUxSW5kZXgxNiA9IG5vZGUxSW5kZXgzMiAqIDI7XG5cdGNvbnN0IG5vZGUySW5kZXgxNiA9IG5vZGUySW5kZXgzMiAqIDI7XG5cdGNvbnN0IGlzTGVhZjEgPSBJU19MRUFGKCBub2RlMUluZGV4MTYsIHVpbnQxNkFycmF5MSApO1xuXHRjb25zdCBpc0xlYWYyID0gSVNfTEVBRiggbm9kZTJJbmRleDE2LCB1aW50MTZBcnJheTIgKTtcblx0bGV0IHJlc3VsdCA9IGZhbHNlO1xuXHRpZiAoIGlzTGVhZjIgJiYgaXNMZWFmMSApIHtcblxuXHRcdC8vIGlmIGJvdGggYm91bmRzIGFyZSBsZWFmIG5vZGVzIHRoZW4gZmlyZSB0aGUgY2FsbGJhY2sgaWYgdGhlIGJveGVzIGludGVyc2VjdFxuXHRcdC8vIE5vdGUgdGhlIFwibm9kZUluZGV4XCIgdmFsdWVzIGFyZSBqdXN0IGludGVuZGVkIHRvIGJlIHVzZWQgYXMgdW5pcXVlIGlkZW50aWZpZXJzIGluIHRoZSB0cmVlIGFuZFxuXHRcdC8vIG5vdCB1c2VkIGZvciBhY2Nlc3NpbmcgZGF0YVxuXHRcdGlmICggcmV2ZXJzZWQgKSB7XG5cblx0XHRcdHJlc3VsdCA9IGludGVyc2VjdHNSYW5nZXNGdW5jKFxuXHRcdFx0XHRPRkZTRVQoIG5vZGUySW5kZXgzMiwgdWludDMyQXJyYXkyICksIENPVU5UKCBub2RlMkluZGV4MzIgKiAyLCB1aW50MTZBcnJheTIgKSxcblx0XHRcdFx0T0ZGU0VUKCBub2RlMUluZGV4MzIsIHVpbnQzMkFycmF5MSApLCBDT1VOVCggbm9kZTFJbmRleDMyICogMiwgdWludDE2QXJyYXkxICksXG5cdFx0XHRcdGRlcHRoMiwgbm9kZTJJbmRleE9mZnNldCArIG5vZGUySW5kZXgzMiAvIFVJTlQzMl9QRVJfTk9ERSxcblx0XHRcdFx0ZGVwdGgxLCBub2RlMUluZGV4T2Zmc2V0ICsgbm9kZTFJbmRleDMyIC8gVUlOVDMyX1BFUl9OT0RFLFxuXHRcdFx0KTtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdHJlc3VsdCA9IGludGVyc2VjdHNSYW5nZXNGdW5jKFxuXHRcdFx0XHRPRkZTRVQoIG5vZGUxSW5kZXgzMiwgdWludDMyQXJyYXkxICksIENPVU5UKCBub2RlMUluZGV4MzIgKiAyLCB1aW50MTZBcnJheTEgKSxcblx0XHRcdFx0T0ZGU0VUKCBub2RlMkluZGV4MzIsIHVpbnQzMkFycmF5MiApLCBDT1VOVCggbm9kZTJJbmRleDMyICogMiwgdWludDE2QXJyYXkyICksXG5cdFx0XHRcdGRlcHRoMSwgbm9kZTFJbmRleE9mZnNldCArIG5vZGUxSW5kZXgzMiAvIFVJTlQzMl9QRVJfTk9ERSxcblx0XHRcdFx0ZGVwdGgyLCBub2RlMkluZGV4T2Zmc2V0ICsgbm9kZTJJbmRleDMyIC8gVUlOVDMyX1BFUl9OT0RFLFxuXHRcdFx0KTtcblxuXHRcdH1cblxuXHR9IGVsc2UgaWYgKCBpc0xlYWYyICkge1xuXG5cdFx0Ly8gU1dBUFxuXHRcdC8vIElmIHdlJ3ZlIHRyYXZlcnNlZCB0byB0aGUgbGVhZiBub2RlIG9uIHRoZSBvdGhlciBidmggdGhlbiB3ZSBuZWVkIHRvIHN3YXAgb3ZlclxuXHRcdC8vIHRvIHRyYXZlcnNlIGRvd24gdGhlIGZpcnN0IG9uZVxuXG5cdFx0Ly8gZ2V0IHRoZSBuZXcgYm94IHRvIHVzZVxuXHRcdGNvbnN0IG5ld0JveCA9IF9ib3hQb29sLmdldFByaW1pdGl2ZSgpO1xuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIG5vZGUySW5kZXgzMiApLCBmbG9hdDMyQXJyYXkyLCBuZXdCb3ggKTtcblx0XHRuZXdCb3guYXBwbHlNYXRyaXg0KCBtYXRyaXgydG8xICk7XG5cblx0XHQvLyBnZXQgdGhlIGNoaWxkIGJvdW5kcyB0byBjaGVjayBiZWZvcmUgdHJhdmVyc2FsXG5cdFx0Y29uc3QgY2wxID0gTEVGVF9OT0RFKCBub2RlMUluZGV4MzIgKTtcblx0XHRjb25zdCBjcjEgPSBSSUdIVF9OT0RFKCBub2RlMUluZGV4MzIsIHVpbnQzMkFycmF5MSApO1xuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGNsMSApLCBmbG9hdDMyQXJyYXkxLCBfbGVmdEJveDEgKTtcblx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCBjcjEgKSwgZmxvYXQzMkFycmF5MSwgX3JpZ2h0Qm94MSApO1xuXG5cdFx0Ly8gcHJlY29tcHV0ZSB0aGUgaW50ZXJzZWN0aW9ucyBvdGhlcndpc2UgdGhlIGdsb2JhbCBib3hlcyB3aWxsIGJlIG1vZGlmaWVkIGR1cmluZyB0cmF2ZXJzYWxcblx0XHRjb25zdCBpbnRlcnNlY3RDbDEgPSBuZXdCb3guaW50ZXJzZWN0c0JveCggX2xlZnRCb3gxICk7XG5cdFx0Y29uc3QgaW50ZXJzZWN0Q3IxID0gbmV3Qm94LmludGVyc2VjdHNCb3goIF9yaWdodEJveDEgKTtcblx0XHRyZXN1bHQgPSAoXG5cdFx0XHRpbnRlcnNlY3RDbDEgJiYgX3RyYXZlcnNlKFxuXHRcdFx0XHRub2RlMkluZGV4MzIsIGNsMSwgbWF0cml4MXRvMiwgbWF0cml4MnRvMSwgaW50ZXJzZWN0c1Jhbmdlc0Z1bmMsXG5cdFx0XHRcdG5vZGUySW5kZXhPZmZzZXQsIG5vZGUxSW5kZXhPZmZzZXQsIGRlcHRoMiwgZGVwdGgxICsgMSxcblx0XHRcdFx0bmV3Qm94LCAhIHJldmVyc2VkLFxuXHRcdFx0KVxuXHRcdCkgfHwgKFxuXHRcdFx0aW50ZXJzZWN0Q3IxICYmIF90cmF2ZXJzZShcblx0XHRcdFx0bm9kZTJJbmRleDMyLCBjcjEsIG1hdHJpeDF0bzIsIG1hdHJpeDJ0bzEsIGludGVyc2VjdHNSYW5nZXNGdW5jLFxuXHRcdFx0XHRub2RlMkluZGV4T2Zmc2V0LCBub2RlMUluZGV4T2Zmc2V0LCBkZXB0aDIsIGRlcHRoMSArIDEsXG5cdFx0XHRcdG5ld0JveCwgISByZXZlcnNlZCxcblx0XHRcdClcblx0XHQpO1xuXG5cdFx0X2JveFBvb2wucmVsZWFzZVByaW1pdGl2ZSggbmV3Qm94ICk7XG5cblx0fSBlbHNlIHtcblxuXHRcdC8vIGlmIG5laXRoZXIgYXJlIGxlYXZlcyB0aGVuIHdlIHNob3VsZCBzd2FwIGlmIG9uZSBvZiB0aGUgY2hpbGRyZW4gZG9lcyBub3Rcblx0XHQvLyBpbnRlcnNlY3Qgd2l0aCB0aGUgY3VycmVudCBib3VuZHNcblxuXHRcdC8vIGdldCB0aGUgY2hpbGQgYm91bmRzIHRvIGNoZWNrXG5cdFx0Y29uc3QgY2wyID0gTEVGVF9OT0RFKCBub2RlMkluZGV4MzIgKTtcblx0XHRjb25zdCBjcjIgPSBSSUdIVF9OT0RFKCBub2RlMkluZGV4MzIsIHVpbnQzMkFycmF5MiApO1xuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGNsMiApLCBmbG9hdDMyQXJyYXkyLCBfbGVmdEJveDIgKTtcblx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCBjcjIgKSwgZmxvYXQzMkFycmF5MiwgX3JpZ2h0Qm94MiApO1xuXG5cdFx0Y29uc3QgbGVmdEludGVyc2VjdHMgPSBjdXJyQm94LmludGVyc2VjdHNCb3goIF9sZWZ0Qm94MiApO1xuXHRcdGNvbnN0IHJpZ2h0SW50ZXJzZWN0cyA9IGN1cnJCb3guaW50ZXJzZWN0c0JveCggX3JpZ2h0Qm94MiApO1xuXHRcdGlmICggbGVmdEludGVyc2VjdHMgJiYgcmlnaHRJbnRlcnNlY3RzICkge1xuXG5cdFx0XHQvLyBjb250aW51ZSB0byB0cmF2ZXJzZSBib3RoIGNoaWxkcmVuIGlmIHRoZXkgYm90aCBpbnRlcnNlY3Rcblx0XHRcdHJlc3VsdCA9IF90cmF2ZXJzZShcblx0XHRcdFx0bm9kZTFJbmRleDMyLCBjbDIsIG1hdHJpeDJ0bzEsIG1hdHJpeDF0bzIsIGludGVyc2VjdHNSYW5nZXNGdW5jLFxuXHRcdFx0XHRub2RlMUluZGV4T2Zmc2V0LCBub2RlMkluZGV4T2Zmc2V0LCBkZXB0aDEsIGRlcHRoMiArIDEsXG5cdFx0XHRcdGN1cnJCb3gsIHJldmVyc2VkLFxuXHRcdFx0KSB8fCBfdHJhdmVyc2UoXG5cdFx0XHRcdG5vZGUxSW5kZXgzMiwgY3IyLCBtYXRyaXgydG8xLCBtYXRyaXgxdG8yLCBpbnRlcnNlY3RzUmFuZ2VzRnVuYyxcblx0XHRcdFx0bm9kZTFJbmRleE9mZnNldCwgbm9kZTJJbmRleE9mZnNldCwgZGVwdGgxLCBkZXB0aDIgKyAxLFxuXHRcdFx0XHRjdXJyQm94LCByZXZlcnNlZCxcblx0XHRcdCk7XG5cblx0XHR9IGVsc2UgaWYgKCBsZWZ0SW50ZXJzZWN0cyApIHtcblxuXHRcdFx0aWYgKCBpc0xlYWYxICkge1xuXG5cdFx0XHRcdC8vIGlmIHRoZSBjdXJyZW50IGJveCBpcyBhIGxlYWYgdGhlbiBqdXN0IGNvbnRpbnVlXG5cdFx0XHRcdHJlc3VsdCA9IF90cmF2ZXJzZShcblx0XHRcdFx0XHRub2RlMUluZGV4MzIsIGNsMiwgbWF0cml4MnRvMSwgbWF0cml4MXRvMiwgaW50ZXJzZWN0c1Jhbmdlc0Z1bmMsXG5cdFx0XHRcdFx0bm9kZTFJbmRleE9mZnNldCwgbm9kZTJJbmRleE9mZnNldCwgZGVwdGgxLCBkZXB0aDIgKyAxLFxuXHRcdFx0XHRcdGN1cnJCb3gsIHJldmVyc2VkLFxuXHRcdFx0XHQpO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdC8vIFNXQVBcblx0XHRcdFx0Ly8gaWYgb25seSBvbmUgYm94IGludGVyc2VjdHMgdGhlbiB3ZSBoYXZlIHRvIHN3YXAgdG8gdGhlIG90aGVyIGJ2aCB0byBjb250aW51ZVxuXHRcdFx0XHRjb25zdCBuZXdCb3ggPSBfYm94UG9vbC5nZXRQcmltaXRpdmUoKTtcblx0XHRcdFx0bmV3Qm94LmNvcHkoIF9sZWZ0Qm94MiApLmFwcGx5TWF0cml4NCggbWF0cml4MnRvMSApO1xuXG5cdFx0XHRcdGNvbnN0IGNsMSA9IExFRlRfTk9ERSggbm9kZTFJbmRleDMyICk7XG5cdFx0XHRcdGNvbnN0IGNyMSA9IFJJR0hUX05PREUoIG5vZGUxSW5kZXgzMiwgdWludDMyQXJyYXkxICk7XG5cdFx0XHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGNsMSApLCBmbG9hdDMyQXJyYXkxLCBfbGVmdEJveDEgKTtcblx0XHRcdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggY3IxICksIGZsb2F0MzJBcnJheTEsIF9yaWdodEJveDEgKTtcblxuXHRcdFx0XHQvLyBwcmVjb21wdXRlIHRoZSBpbnRlcnNlY3Rpb25zIG90aGVyd2lzZSB0aGUgZ2xvYmFsIGJveGVzIHdpbGwgYmUgbW9kaWZpZWQgZHVyaW5nIHRyYXZlcnNhbFxuXHRcdFx0XHRjb25zdCBpbnRlcnNlY3RDbDEgPSBuZXdCb3guaW50ZXJzZWN0c0JveCggX2xlZnRCb3gxICk7XG5cdFx0XHRcdGNvbnN0IGludGVyc2VjdENyMSA9IG5ld0JveC5pbnRlcnNlY3RzQm94KCBfcmlnaHRCb3gxICk7XG5cdFx0XHRcdHJlc3VsdCA9IChcblx0XHRcdFx0XHRpbnRlcnNlY3RDbDEgJiYgX3RyYXZlcnNlKFxuXHRcdFx0XHRcdFx0Y2wyLCBjbDEsIG1hdHJpeDF0bzIsIG1hdHJpeDJ0bzEsIGludGVyc2VjdHNSYW5nZXNGdW5jLFxuXHRcdFx0XHRcdFx0bm9kZTJJbmRleE9mZnNldCwgbm9kZTFJbmRleE9mZnNldCwgZGVwdGgyLCBkZXB0aDEgKyAxLFxuXHRcdFx0XHRcdFx0bmV3Qm94LCAhIHJldmVyc2VkLFxuXHRcdFx0XHRcdClcblx0XHRcdFx0KSB8fCAoXG5cdFx0XHRcdFx0aW50ZXJzZWN0Q3IxICYmIF90cmF2ZXJzZShcblx0XHRcdFx0XHRcdGNsMiwgY3IxLCBtYXRyaXgxdG8yLCBtYXRyaXgydG8xLCBpbnRlcnNlY3RzUmFuZ2VzRnVuYyxcblx0XHRcdFx0XHRcdG5vZGUySW5kZXhPZmZzZXQsIG5vZGUxSW5kZXhPZmZzZXQsIGRlcHRoMiwgZGVwdGgxICsgMSxcblx0XHRcdFx0XHRcdG5ld0JveCwgISByZXZlcnNlZCxcblx0XHRcdFx0XHQpXG5cdFx0XHRcdCk7XG5cblx0XHRcdFx0X2JveFBvb2wucmVsZWFzZVByaW1pdGl2ZSggbmV3Qm94ICk7XG5cblx0XHRcdH1cblxuXHRcdH0gZWxzZSBpZiAoIHJpZ2h0SW50ZXJzZWN0cyApIHtcblxuXHRcdFx0aWYgKCBpc0xlYWYxICkge1xuXG5cdFx0XHRcdC8vIGlmIHRoZSBjdXJyZW50IGJveCBpcyBhIGxlYWYgdGhlbiBqdXN0IGNvbnRpbnVlXG5cdFx0XHRcdHJlc3VsdCA9IF90cmF2ZXJzZShcblx0XHRcdFx0XHRub2RlMUluZGV4MzIsIGNyMiwgbWF0cml4MnRvMSwgbWF0cml4MXRvMiwgaW50ZXJzZWN0c1Jhbmdlc0Z1bmMsXG5cdFx0XHRcdFx0bm9kZTFJbmRleE9mZnNldCwgbm9kZTJJbmRleE9mZnNldCwgZGVwdGgxLCBkZXB0aDIgKyAxLFxuXHRcdFx0XHRcdGN1cnJCb3gsIHJldmVyc2VkLFxuXHRcdFx0XHQpO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdC8vIFNXQVBcblx0XHRcdFx0Ly8gaWYgb25seSBvbmUgYm94IGludGVyc2VjdHMgdGhlbiB3ZSBoYXZlIHRvIHN3YXAgdG8gdGhlIG90aGVyIGJ2aCB0byBjb250aW51ZVxuXHRcdFx0XHRjb25zdCBuZXdCb3ggPSBfYm94UG9vbC5nZXRQcmltaXRpdmUoKTtcblx0XHRcdFx0bmV3Qm94LmNvcHkoIF9yaWdodEJveDIgKS5hcHBseU1hdHJpeDQoIG1hdHJpeDJ0bzEgKTtcblxuXHRcdFx0XHRjb25zdCBjbDEgPSBMRUZUX05PREUoIG5vZGUxSW5kZXgzMiApO1xuXHRcdFx0XHRjb25zdCBjcjEgPSBSSUdIVF9OT0RFKCBub2RlMUluZGV4MzIsIHVpbnQzMkFycmF5MSApO1xuXHRcdFx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCBjbDEgKSwgZmxvYXQzMkFycmF5MSwgX2xlZnRCb3gxICk7XG5cdFx0XHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGNyMSApLCBmbG9hdDMyQXJyYXkxLCBfcmlnaHRCb3gxICk7XG5cblx0XHRcdFx0Ly8gcHJlY29tcHV0ZSB0aGUgaW50ZXJzZWN0aW9ucyBvdGhlcndpc2UgdGhlIGdsb2JhbCBib3hlcyB3aWxsIGJlIG1vZGlmaWVkIGR1cmluZyB0cmF2ZXJzYWxcblx0XHRcdFx0Y29uc3QgaW50ZXJzZWN0Q2wxID0gbmV3Qm94LmludGVyc2VjdHNCb3goIF9sZWZ0Qm94MSApO1xuXHRcdFx0XHRjb25zdCBpbnRlcnNlY3RDcjEgPSBuZXdCb3guaW50ZXJzZWN0c0JveCggX3JpZ2h0Qm94MSApO1xuXHRcdFx0XHRyZXN1bHQgPSAoXG5cdFx0XHRcdFx0aW50ZXJzZWN0Q2wxICYmIF90cmF2ZXJzZShcblx0XHRcdFx0XHRcdGNyMiwgY2wxLCBtYXRyaXgxdG8yLCBtYXRyaXgydG8xLCBpbnRlcnNlY3RzUmFuZ2VzRnVuYyxcblx0XHRcdFx0XHRcdG5vZGUySW5kZXhPZmZzZXQsIG5vZGUxSW5kZXhPZmZzZXQsIGRlcHRoMiwgZGVwdGgxICsgMSxcblx0XHRcdFx0XHRcdG5ld0JveCwgISByZXZlcnNlZCxcblx0XHRcdFx0XHQpXG5cdFx0XHRcdCkgfHwgKFxuXHRcdFx0XHRcdGludGVyc2VjdENyMSAmJiBfdHJhdmVyc2UoXG5cdFx0XHRcdFx0XHRjcjIsIGNyMSwgbWF0cml4MXRvMiwgbWF0cml4MnRvMSwgaW50ZXJzZWN0c1Jhbmdlc0Z1bmMsXG5cdFx0XHRcdFx0XHRub2RlMkluZGV4T2Zmc2V0LCBub2RlMUluZGV4T2Zmc2V0LCBkZXB0aDIsIGRlcHRoMSArIDEsXG5cdFx0XHRcdFx0XHRuZXdCb3gsICEgcmV2ZXJzZWQsXG5cdFx0XHRcdFx0KVxuXHRcdFx0XHQpO1xuXG5cdFx0XHRcdF9ib3hQb29sLnJlbGVhc2VQcmltaXRpdmUoIG5ld0JveCApO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0fVxuXG5cdHJldHVybiByZXN1bHQ7XG5cbn1cblxuIiwgImltcG9ydCB7IENPVU5ULCBJU19MRUFGLCBMRUZUX05PREUsIE9GRlNFVCwgUklHSFRfTk9ERSwgU1BMSVRfQVhJUyB9IGZyb20gJy4vdXRpbHMvbm9kZUJ1ZmZlclV0aWxzLmpzJztcblxuZXhwb3J0IGNvbnN0IEJWSFRyYXZlcnNhbEhlbHBlciA9IG5ldyAoIGNsYXNzIHtcblxuXHRjb25zdHJ1Y3RvcigpIHtcblxuXHRcdGxldCBidWZmZXIgPSBudWxsO1xuXHRcdGxldCB1aW50MzJBcnJheSA9IG51bGw7XG5cdFx0bGV0IHVpbnQxNkFycmF5ID0gbnVsbDtcblx0XHRsZXQgdHJhdmVyc2luZyA9IGZhbHNlO1xuXG5cdFx0dGhpcy5yb290ID0gbnVsbDtcblx0XHR0aGlzLmJ1ZmZlciA9IG51bGw7XG5cdFx0dGhpcy51aW50MzJBcnJheSA9IG51bGw7XG5cdFx0dGhpcy51aW50MTZBcnJheSA9IG51bGw7XG5cblx0XHR0aGlzLnNldEJWSCA9ICggYnZoLCByb290ICkgPT4ge1xuXG5cdFx0XHRpZiAoIHRyYXZlcnNpbmcgKSB7XG5cblx0XHRcdFx0dGhyb3cgbmV3IEVycm9yKCAnQlZIVHJhdmVyc2FsSGVscGVyOiBjYW5ub3QgY2FsbCBzZXRCVkggZHVyaW5nIGFuIGFjdGl2ZSB0cmF2ZXJzYWwuJyApO1xuXG5cdFx0XHR9XG5cblx0XHRcdHRoaXMucm9vdCA9IHJvb3Q7XG5cdFx0XHR0aGlzLmJ1ZmZlciA9IGJ1ZmZlciA9IGJ2aC5fcm9vdHNbIHJvb3QgXTtcblx0XHRcdHRoaXMudWludDE2QXJyYXkgPSB1aW50MTZBcnJheSA9IG5ldyBVaW50MTZBcnJheSggYnVmZmVyICk7XG5cdFx0XHR0aGlzLnVpbnQzMkFycmF5ID0gdWludDMyQXJyYXkgPSBuZXcgVWludDMyQXJyYXkoIGJ1ZmZlciApO1xuXG5cdFx0fTtcblxuXHRcdHRoaXMucmVzZXQgPSAoKSA9PiB7XG5cblx0XHRcdHRoaXMucm9vdCA9IG51bGw7XG5cdFx0XHR0aGlzLmJ1ZmZlciA9IGJ1ZmZlciA9IG51bGw7XG5cdFx0XHR0aGlzLnVpbnQxNkFycmF5ID0gdWludDE2QXJyYXkgPSBudWxsO1xuXHRcdFx0dGhpcy51aW50MzJBcnJheSA9IHVpbnQzMkFycmF5ID0gbnVsbDtcblxuXHRcdH07XG5cblx0XHR0aGlzLmdldFJhbmdlU3RhcnQgPSBub2RlMzJJbmRleCA9PiB7XG5cblx0XHRcdGxldCBub2RlMTZJbmRleCA9IG5vZGUzMkluZGV4ICogMjtcblx0XHRcdHdoaWxlICggISBJU19MRUFGKCBub2RlMTZJbmRleCwgdWludDE2QXJyYXkgKSApIHtcblxuXHRcdFx0XHRub2RlMzJJbmRleCA9IExFRlRfTk9ERSggbm9kZTMySW5kZXggKTtcblx0XHRcdFx0bm9kZTE2SW5kZXggPSBub2RlMzJJbmRleCAqIDI7XG5cblx0XHRcdH1cblxuXHRcdFx0cmV0dXJuIE9GRlNFVCggbm9kZTMySW5kZXgsIHVpbnQzMkFycmF5ICk7XG5cblx0XHR9O1xuXG5cdFx0dGhpcy5nZXRSYW5nZUVuZCA9IG5vZGUzMkluZGV4ID0+IHtcblxuXHRcdFx0bGV0IG5vZGUxNkluZGV4ID0gbm9kZTMySW5kZXggKiAyO1xuXHRcdFx0d2hpbGUgKCAhIElTX0xFQUYoIG5vZGUxNkluZGV4LCB1aW50MTZBcnJheSApICkge1xuXG5cdFx0XHRcdG5vZGUzMkluZGV4ID0gUklHSFRfTk9ERSggbm9kZTMySW5kZXgsIHVpbnQzMkFycmF5ICk7XG5cdFx0XHRcdG5vZGUxNkluZGV4ID0gbm9kZTMySW5kZXggKiAyO1xuXG5cdFx0XHR9XG5cblx0XHRcdHJldHVybiBPRkZTRVQoIG5vZGUzMkluZGV4LCB1aW50MzJBcnJheSApICsgQ09VTlQoIG5vZGUxNkluZGV4LCB1aW50MTZBcnJheSApO1xuXG5cdFx0fTtcblxuXHRcdC8vIGludGVybmFsIHJlY3Vyc2l2ZSB3YWxrIC0gdGhlIHB1YmxpYyBcInRyYXZlcnNlQnVmZmVyXCIgd3JhcHMgdGhpcyB3aXRoIHRoZSByZS1lbnRyYW5jeSBndWFyZFxuXHRcdGNvbnN0IHdhbGsgPSAoIGNhbGxiYWNrLCBub2RlMzJJbmRleCwgZGVwdGggKSA9PiB7XG5cblx0XHRcdGNvbnN0IG5vZGUxNkluZGV4ID0gbm9kZTMySW5kZXggKiAyO1xuXHRcdFx0Y29uc3QgaXNMZWFmID0gSVNfTEVBRiggbm9kZTE2SW5kZXgsIHVpbnQxNkFycmF5ICk7XG5cdFx0XHRjb25zdCBzdG9wVHJhdmVyc2FsID0gY2FsbGJhY2soIGRlcHRoLCBpc0xlYWYsIG5vZGUzMkluZGV4ICk7XG5cdFx0XHRpZiAoICEgc3RvcFRyYXZlcnNhbCAmJiAhIGlzTGVhZiApIHtcblxuXHRcdFx0XHRjb25zdCBsZWZ0ID0gTEVGVF9OT0RFKCBub2RlMzJJbmRleCApO1xuXHRcdFx0XHRjb25zdCByaWdodCA9IFJJR0hUX05PREUoIG5vZGUzMkluZGV4LCB1aW50MzJBcnJheSApO1xuXHRcdFx0XHR3YWxrKCBjYWxsYmFjaywgbGVmdCwgZGVwdGggKyAxICk7XG5cdFx0XHRcdHdhbGsoIGNhbGxiYWNrLCByaWdodCwgZGVwdGggKyAxICk7XG5cblx0XHRcdH1cblxuXHRcdH07XG5cblx0XHR0aGlzLnRyYXZlcnNlQnVmZmVyID0gY2FsbGJhY2sgPT4ge1xuXG5cdFx0XHRpZiAoIHRyYXZlcnNpbmcgKSB7XG5cblx0XHRcdFx0dGhyb3cgbmV3IEVycm9yKCAnQlZIVHJhdmVyc2FsSGVscGVyOiBjYW5ub3Qgc3RhcnQgYSB0cmF2ZXJzYWwgZHVyaW5nIGFuIGFjdGl2ZSB0cmF2ZXJzYWwuJyApO1xuXG5cdFx0XHR9XG5cblx0XHRcdHRyYXZlcnNpbmcgPSB0cnVlO1xuXHRcdFx0dHJ5IHtcblxuXHRcdFx0XHR3YWxrKCBjYWxsYmFjaywgMCwgMCApO1xuXG5cdFx0XHR9IGZpbmFsbHkge1xuXG5cdFx0XHRcdHRyYXZlcnNpbmcgPSBmYWxzZTtcblxuXHRcdFx0fVxuXG5cdFx0fTtcblxuXHRcdHRoaXMudHJhdmVyc2UgPSBjYWxsYmFjayA9PiB7XG5cblx0XHRcdHRoaXMudHJhdmVyc2VCdWZmZXIoICggZGVwdGgsIGlzTGVhZiwgbm9kZTMySW5kZXggKSA9PiB7XG5cblx0XHRcdFx0aWYgKCBpc0xlYWYgKSB7XG5cblx0XHRcdFx0XHRjb25zdCBub2RlMTZJbmRleCA9IG5vZGUzMkluZGV4ICogMjtcblx0XHRcdFx0XHRjb25zdCBvZmZzZXQgPSB1aW50MzJBcnJheVsgbm9kZTMySW5kZXggKyA2IF07XG5cdFx0XHRcdFx0Y29uc3QgY291bnQgPSB1aW50MTZBcnJheVsgbm9kZTE2SW5kZXggKyAxNCBdO1xuXHRcdFx0XHRcdHJldHVybiBjYWxsYmFjayggZGVwdGgsIGlzTGVhZiwgbmV3IEZsb2F0MzJBcnJheSggYnVmZmVyLCBub2RlMzJJbmRleCAqIDQsIDYgKSwgb2Zmc2V0LCBjb3VudCApO1xuXG5cdFx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0XHRjb25zdCBzcGxpdEF4aXMgPSBTUExJVF9BWElTKCBub2RlMzJJbmRleCwgdWludDMyQXJyYXkgKTtcblx0XHRcdFx0XHRyZXR1cm4gY2FsbGJhY2soIGRlcHRoLCBpc0xlYWYsIG5ldyBGbG9hdDMyQXJyYXkoIGJ1ZmZlciwgbm9kZTMySW5kZXggKiA0LCA2ICksIHNwbGl0QXhpcyApO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0fSApO1xuXG5cdFx0fTtcblxuXHR9XG5cbn0gKSgpO1xuIiwgIi8qKiBAaW1wb3J0IHsgQnVmZmVyR2VvbWV0cnkgfSBmcm9tICd0aHJlZScgKi9cbmltcG9ydCB7IEJveDMgfSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBTS0lQX0dFTkVSQVRJT04sIERFRkFVTFRfT1BUSU9OUyB9IGZyb20gJy4vQ29uc3RhbnRzLmpzJztcbmltcG9ydCB7IGlzU2hhcmVkQXJyYXlCdWZmZXJTdXBwb3J0ZWQgfSBmcm9tICcuLi91dGlscy9CdWZmZXJVdGlscy5qcyc7XG5pbXBvcnQgeyBlbnN1cmVJbmRleCwgZ2V0Um9vdFByaW1pdGl2ZVJhbmdlcyB9IGZyb20gJy4vYnVpbGQvZ2VvbWV0cnlVdGlscy5qcyc7XG5pbXBvcnQgeyBCVkggfSBmcm9tICcuL0JWSC5qcyc7XG5cbi8vIGNvbnN0cnVjdCBhIG5ldyBidWZmZXIgdGhhdCBwb2ludHMgdG8gdGhlIHNldCBvZiB0cmlhbmdsZXMgcmVwcmVzZW50ZWQgYnkgdGhlIGdpdmVuIHJhbmdlc1xuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlSW5kaXJlY3RCdWZmZXIoIHJhbmdlcywgdXNlU2hhcmVkQXJyYXlCdWZmZXIgKSB7XG5cblx0Y29uc3QgbGFzdFJhbmdlID0gcmFuZ2VzWyByYW5nZXMubGVuZ3RoIC0gMSBdO1xuXHRjb25zdCB1c2VVaW50MzIgPSBsYXN0UmFuZ2Uub2Zmc2V0ICsgbGFzdFJhbmdlLmNvdW50ID4gMiAqKiAxNjtcblxuXHQvLyB1c2UgZ2V0Um9vdEluZGV4UmFuZ2VzIHdoaWNoIGV4Y2x1ZGVzIGdhcHNcblx0Y29uc3QgbGVuZ3RoID0gcmFuZ2VzLnJlZHVjZSggKCBhY2MsIHZhbCApID0+IGFjYyArIHZhbC5jb3VudCwgMCApO1xuXHRjb25zdCBieXRlQ291bnQgPSB1c2VVaW50MzIgPyA0IDogMjtcblx0Y29uc3QgYnVmZmVyID0gdXNlU2hhcmVkQXJyYXlCdWZmZXIgPyBuZXcgU2hhcmVkQXJyYXlCdWZmZXIoIGxlbmd0aCAqIGJ5dGVDb3VudCApIDogbmV3IEFycmF5QnVmZmVyKCBsZW5ndGggKiBieXRlQ291bnQgKTtcblx0Y29uc3QgaW5kaXJlY3RCdWZmZXIgPSB1c2VVaW50MzIgPyBuZXcgVWludDMyQXJyYXkoIGJ1ZmZlciApIDogbmV3IFVpbnQxNkFycmF5KCBidWZmZXIgKTtcblxuXHQvLyBjb25zdHJ1Y3QgYSBjb21wYWN0IGZvcm0gb2YgdGhlIHRyaWFuZ2xlcyBpbiB0aGVzZSByYW5nZXNcblx0bGV0IGluZGV4ID0gMDtcblx0Zm9yICggbGV0IHIgPSAwOyByIDwgcmFuZ2VzLmxlbmd0aDsgciArKyApIHtcblxuXHRcdGNvbnN0IHsgb2Zmc2V0LCBjb3VudCB9ID0gcmFuZ2VzWyByIF07XG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgY291bnQ7IGkgKysgKSB7XG5cblx0XHRcdGluZGlyZWN0QnVmZmVyWyBpbmRleCArIGkgXSA9IG9mZnNldCArIGk7XG5cblx0XHR9XG5cblx0XHRpbmRleCArPSBjb3VudDtcblxuXHR9XG5cblx0cmV0dXJuIGluZGlyZWN0QnVmZmVyO1xuXG59XG5cbi8qKlxuICogQWJzdHJhY3QgYmFzZSBjbGFzcyBmb3IgZ2VvbWV0cnktYmFja2VkIEJWSCBpbXBsZW1lbnRhdGlvbnMuIEhhbmRsZXMgZ2VvbWV0cnlcbiAqIGluZGV4aW5nLCBpbmRpcmVjdCBtb2RlLCBhbmQgYm91bmRpbmcgYm94IGluaXRpYWxpemF0aW9uLiBTdWJjbGFzc2VzIGltcGxlbWVudFxuICogcHJpbWl0aXZlLXNwZWNpZmljIGJvdW5kcyBjb21wdXRhdGlvbiBhbmQgcmF5Y2FzdGluZyB2aWEgYHdyaXRlUHJpbWl0aXZlQm91bmRzYFxuICogYW5kIGByYXljYXN0T2JqZWN0M0RgLlxuICpcbiAqIEBwYXJhbSB7QnVmZmVyR2VvbWV0cnl9IGdlb21ldHJ5XG4gKiBAcGFyYW0ge09iamVjdH0gW29wdGlvbnNdXG4gKiBAcGFyYW0ge251bWJlcn0gW29wdGlvbnMuc3RyYXRlZ3k9Q0VOVEVSXSAtIFNwbGl0IHN0cmF0ZWd5OiBgQ0VOVEVSYCwgYEFWRVJBR0VgLCBvciBgU0FIYC5cbiAqIEBwYXJhbSB7bnVtYmVyfSBbb3B0aW9ucy5tYXhEZXB0aD00MF0gLSBNYXhpbXVtIHRyZWUgZGVwdGguIE5vdGUgdGhhdCB0aGlzIGNhbiBjYXVzZSB0aGUgdGFyZ2V0IGxlYWYgc2l6ZSB0byBub3RcbiAqIGJlIG1ldCBpZiB0aGUgdHJlZSBpcyB0cnVuY2F0ZWQuXG4gKiBAcGFyYW0ge251bWJlcn0gW29wdGlvbnMudGFyZ2V0TGVhZlNpemU9MTBdIC0gVGhlIHRhcmdldCBudW1iZXIgb2YgcHJpbWl0aXZlcyBwZXIgbGVhZiBub2RlLiBOb3RlIHRoYXQgdGhpcyBpc1xuICogYSBzb2Z0IGxpbWl0IGFuZCBnZW5lcmF0aW9uIHN0cmF0ZWdpZXMgbGlrZSBTQUggd2lsbCB0ZXJtaW5hdGUgZWFybHkgaWYgdGhlIGhldXJpc3RpYyBkZXRlcm1pbmVzLlxuICogQHBhcmFtIHtib29sZWFufSBbb3B0aW9ucy5zZXRCb3VuZGluZ0JveD10cnVlXSAtIFNldCBgZ2VvbWV0cnkuYm91bmRpbmdCb3hgIGlmIG5vdCBhbHJlYWR5IHByZXNlbnQuXG4gKiBAcGFyYW0ge2Jvb2xlYW59IFtvcHRpb25zLnVzZVNoYXJlZEFycmF5QnVmZmVyPWZhbHNlXSAtIFVzZSBgU2hhcmVkQXJyYXlCdWZmZXJgIGZvciBCVkggcm9vdCBidWZmZXJzLlxuICogQHBhcmFtIHtib29sZWFufSBbb3B0aW9ucy5pbmRpcmVjdD1mYWxzZV0gLSBCdWlsZCB1c2luZyBhbiBpbmRpcmVjdCBidWZmZXIsIGxlYXZpbmcgdGhlIG9yaWdpbmFsIGluZGV4IHVubW9kaWZpZWQuXG4gKiBAcGFyYW0ge2Jvb2xlYW59IFtvcHRpb25zLnZlcmJvc2U9dHJ1ZV0gLSBMb2cgYnVpbGQgcHJvZ3Jlc3MgdG8gdGhlIGNvbnNvbGUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufG51bGx9IFtvcHRpb25zLm9uUHJvZ3Jlc3M9bnVsbF0gLSBDYWxsZWQgd2l0aCBhIHByb2dyZXNzIHZhbHVlIGluIFswLCAxXSBkdXJpbmcgYnVpbGQuXG4gKiBAcGFyYW0ge09iamVjdHxudWxsfSBbb3B0aW9ucy5yYW5nZT1udWxsXSAtIFJlc3RyaWN0IHRoZSBCVkggdG8gYSBzcGVjaWZpYyBnZW9tZXRyeSBncm91cCByYW5nZS5cbiAqIEBleHRlbmRzIEJWSFxuICovXG5leHBvcnQgY2xhc3MgR2VvbWV0cnlCVkggZXh0ZW5kcyBCVkgge1xuXG5cdC8qKlxuXHQgKiBXaGV0aGVyIHRoZSBCVkggd2FzIGJ1aWx0IGluIGluZGlyZWN0IG1vZGUuXG5cdCAqIEB0eXBlIHtib29sZWFufVxuXHQgKiBAcmVhZG9ubHlcblx0ICovXG5cdGdldCBpbmRpcmVjdCgpIHtcblxuXHRcdHJldHVybiAhICEgdGhpcy5faW5kaXJlY3RCdWZmZXI7XG5cblx0fVxuXG5cdGdldCBwcmltaXRpdmVTdHJpZGUoKSB7XG5cblx0XHRyZXR1cm4gbnVsbDtcblxuXHR9XG5cblx0Z2V0IHByaW1pdGl2ZUJ1ZmZlclN0cmlkZSgpIHtcblxuXHRcdHJldHVybiB0aGlzLmluZGlyZWN0ID8gMSA6IHRoaXMucHJpbWl0aXZlU3RyaWRlO1xuXG5cdH1cblx0c2V0IHByaW1pdGl2ZUJ1ZmZlclN0cmlkZSggdiApIHt9XG5cblx0Z2V0IHByaW1pdGl2ZUJ1ZmZlcigpIHtcblxuXHRcdHJldHVybiB0aGlzLmluZGlyZWN0ID8gdGhpcy5faW5kaXJlY3RCdWZmZXIgOiB0aGlzLmdlb21ldHJ5LmluZGV4LmFycmF5O1xuXG5cdH1cblx0c2V0IHByaW1pdGl2ZUJ1ZmZlciggdiApIHt9XG5cblx0Y29uc3RydWN0b3IoIGdlb21ldHJ5LCBvcHRpb25zID0ge30gKSB7XG5cblx0XHRpZiAoICEgZ2VvbWV0cnkuaXNCdWZmZXJHZW9tZXRyeSApIHtcblxuXHRcdFx0dGhyb3cgbmV3IEVycm9yKCAnQlZIOiBPbmx5IEJ1ZmZlckdlb21ldHJpZXMgYXJlIHN1cHBvcnRlZC4nICk7XG5cblx0XHR9IGVsc2UgaWYgKCBnZW9tZXRyeS5pbmRleCAmJiBnZW9tZXRyeS5pbmRleC5pc0ludGVybGVhdmVkQnVmZmVyQXR0cmlidXRlICkge1xuXG5cdFx0XHR0aHJvdyBuZXcgRXJyb3IoICdCVkg6IEludGVybGVhdmVkQnVmZmVyQXR0cmlidXRlIGlzIG5vdCBzdXBwb3J0ZWQgZm9yIHRoZSBpbmRleCBhdHRyaWJ1dGUuJyApO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCBvcHRpb25zLnVzZVNoYXJlZEFycmF5QnVmZmVyICYmICEgaXNTaGFyZWRBcnJheUJ1ZmZlclN1cHBvcnRlZCgpICkge1xuXG5cdFx0XHR0aHJvdyBuZXcgRXJyb3IoICdCVkg6IFNoYXJlZEFycmF5QnVmZmVyIGlzIG5vdCBhdmFpbGFibGUuJyApO1xuXG5cdFx0fVxuXG5cdFx0c3VwZXIoKTtcblxuXHRcdC8vIHJldGFpbiByZWZlcmVuY2VzIHRvIHRoZSBnZW9tZXRyeSBzbyB3ZSBjYW4gdXNlIHRoZW0gaXQgd2l0aG91dCBoYXZpbmcgdG9cblx0XHQvLyB0YWtlIGEgZ2VvbWV0cnkgcmVmZXJlbmNlIGluIGV2ZXJ5IGZ1bmN0aW9uLlxuXG5cdFx0LyoqXG5cdFx0ICogVGhlIGdlb21ldHJ5IHRoaXMgQlZIIHdhcyBidWlsdCBmcm9tLlxuXHRcdCAqIEB0eXBlIHtCdWZmZXJHZW9tZXRyeX1cblx0XHQgKiBAcmVhZG9ubHlcblx0XHQgKi9cblx0XHR0aGlzLmdlb21ldHJ5ID0gZ2VvbWV0cnk7XG5cdFx0dGhpcy5yZXNvbHZlUHJpbWl0aXZlSW5kZXggPSBvcHRpb25zLmluZGlyZWN0ID8gaSA9PiB0aGlzLl9pbmRpcmVjdEJ1ZmZlclsgaSBdIDogaSA9PiBpO1xuXHRcdHRoaXMucHJpbWl0aXZlQnVmZmVyID0gbnVsbDtcblx0XHR0aGlzLnByaW1pdGl2ZUJ1ZmZlclN0cmlkZSA9IG51bGw7XG5cdFx0dGhpcy5faW5kaXJlY3RCdWZmZXIgPSBudWxsO1xuXG5cdFx0b3B0aW9ucyA9IHtcblx0XHRcdC4uLkRFRkFVTFRfT1BUSU9OUyxcblx0XHRcdC4uLm9wdGlvbnMsXG5cdFx0fTtcblxuXHRcdC8vIGJ1aWxkIHRoZSBCVkggdW5sZXNzIHdlJ3JlIGRlc2VyaWFsaXppbmdcblx0XHRpZiAoICEgb3B0aW9uc1sgU0tJUF9HRU5FUkFUSU9OIF0gKSB7XG5cblx0XHRcdHRoaXMuaW5pdCggb3B0aW9ucyApO1xuXG5cdFx0fVxuXG5cdH1cblxuXHRpbml0KCBvcHRpb25zICkge1xuXG5cdFx0Y29uc3QgeyBnZW9tZXRyeSwgcHJpbWl0aXZlU3RyaWRlIH0gPSB0aGlzO1xuXG5cdFx0aWYgKCBvcHRpb25zLmluZGlyZWN0ICkge1xuXG5cdFx0XHQvLyBjb25zdHJ1Y3QgYW4gYnVmZmVyIHRoYXQgaXMgaW5kaXJlY3RseSBzb3J0cyB0aGUgdHJpYW5nbGVzIHVzZWQgZm9yIHRoZSBCVkhcblx0XHRcdGNvbnN0IHJhbmdlcyA9IGdldFJvb3RQcmltaXRpdmVSYW5nZXMoIGdlb21ldHJ5LCBvcHRpb25zLnJhbmdlLCBwcmltaXRpdmVTdHJpZGUgKTtcblx0XHRcdGNvbnN0IGluZGlyZWN0QnVmZmVyID0gZ2VuZXJhdGVJbmRpcmVjdEJ1ZmZlciggcmFuZ2VzLCBvcHRpb25zLnVzZVNoYXJlZEFycmF5QnVmZmVyICk7XG5cdFx0XHR0aGlzLl9pbmRpcmVjdEJ1ZmZlciA9IGluZGlyZWN0QnVmZmVyO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0ZW5zdXJlSW5kZXgoIGdlb21ldHJ5LCBvcHRpb25zICk7XG5cblx0XHR9XG5cblx0XHRzdXBlci5pbml0KCBvcHRpb25zICk7XG5cblx0XHRpZiAoICEgZ2VvbWV0cnkuYm91bmRpbmdCb3ggJiYgb3B0aW9ucy5zZXRCb3VuZGluZ0JveCApIHtcblxuXHRcdFx0Z2VvbWV0cnkuYm91bmRpbmdCb3ggPSB0aGlzLmdldEJvdW5kaW5nQm94KCBuZXcgQm94MygpICk7XG5cblx0XHR9XG5cblx0fVxuXG5cdC8vIEFic3RyYWN0IG1ldGhvZHMgdG8gYmUgaW1wbGVtZW50ZWQgYnkgc3ViY2xhc3Nlc1xuXHRnZXRSb290UmFuZ2VzKCByYW5nZSApIHtcblxuXHRcdC8vIFRPRE86IGNhbiB3ZSBhdm9pZCBwYXNzaW5nIG9wdGlvbnMgaW4gaGVyZVxuXHRcdGlmICggdGhpcy5pbmRpcmVjdCApIHtcblxuXHRcdFx0cmV0dXJuIFsgeyBvZmZzZXQ6IDAsIGNvdW50OiB0aGlzLl9pbmRpcmVjdEJ1ZmZlci5sZW5ndGggfSBdO1xuXG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRyZXR1cm4gZ2V0Um9vdFByaW1pdGl2ZVJhbmdlcyggdGhpcy5nZW9tZXRyeSwgcmFuZ2UsIHRoaXMucHJpbWl0aXZlU3RyaWRlICk7XG5cblx0XHR9XG5cblx0fVxuXG5cdHJheWNhc3RPYmplY3QzRCggLyogb2JqZWN0LCByYXljYXN0ZXIsIGludGVyc2VjdHMgPSBbXSAqLyApIHtcblxuXHRcdHRocm93IG5ldyBFcnJvciggJ0JWSDogcmF5Y2FzdE9iamVjdDNEKCkgbm90IGltcGxlbWVudGVkJyApO1xuXG5cdH1cblxufVxuIiwgImV4cG9ydCBmdW5jdGlvbiBpc1NoYXJlZEFycmF5QnVmZmVyU3VwcG9ydGVkKCkge1xuXG5cdHJldHVybiB0eXBlb2YgU2hhcmVkQXJyYXlCdWZmZXIgIT09ICd1bmRlZmluZWQnO1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb252ZXJ0VG9CdWZmZXJUeXBlKCBhcnJheSwgQnVmZmVyQ29uc3RydWN0b3IgKSB7XG5cblx0aWYgKCBhcnJheSA9PT0gbnVsbCApIHtcblxuXHRcdHJldHVybiBhcnJheTtcblxuXHR9IGVsc2UgaWYgKCBhcnJheS5idWZmZXIgKSB7XG5cblx0XHRjb25zdCBidWZmZXIgPSBhcnJheS5idWZmZXI7XG5cdFx0aWYgKCBidWZmZXIuY29uc3RydWN0b3IgPT09IEJ1ZmZlckNvbnN0cnVjdG9yICkge1xuXG5cdFx0XHRyZXR1cm4gYXJyYXk7XG5cblx0XHR9XG5cblx0XHRjb25zdCBBcnJheUNvbnN0cnVjdG9yID0gYXJyYXkuY29uc3RydWN0b3I7XG5cdFx0Y29uc3QgcmVzdWx0ID0gbmV3IEFycmF5Q29uc3RydWN0b3IoIG5ldyBCdWZmZXJDb25zdHJ1Y3RvciggYnVmZmVyLmJ5dGVMZW5ndGggKSApO1xuXHRcdHJlc3VsdC5zZXQoIGFycmF5ICk7XG5cdFx0cmV0dXJuIHJlc3VsdDtcblxuXHR9IGVsc2Uge1xuXG5cdFx0aWYgKCBhcnJheS5jb25zdHJ1Y3RvciA9PT0gQnVmZmVyQ29uc3RydWN0b3IgKSB7XG5cblx0XHRcdHJldHVybiBhcnJheTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IHJlc3VsdCA9IG5ldyBCdWZmZXJDb25zdHJ1Y3RvciggYXJyYXkuYnl0ZUxlbmd0aCApO1xuXHRcdG5ldyBVaW50OEFycmF5KCByZXN1bHQgKS5zZXQoIG5ldyBVaW50OEFycmF5KCBhcnJheSApICk7XG5cdFx0cmV0dXJuIHJlc3VsdDtcblxuXHR9XG5cbn1cbiIsICJpbXBvcnQgeyBCdWZmZXJBdHRyaWJ1dGUgfSBmcm9tICd0aHJlZSc7XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRWZXJ0ZXhDb3VudCggZ2VvICkge1xuXG5cdHJldHVybiBnZW8uaW5kZXggPyBnZW8uaW5kZXguY291bnQgOiBnZW8uYXR0cmlidXRlcy5wb3NpdGlvbi5jb3VudDtcblxufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VHJpQ291bnQoIGdlbyApIHtcblxuXHRyZXR1cm4gZ2V0VmVydGV4Q291bnQoIGdlbyApIC8gMztcblxufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0SW5kZXhBcnJheSggdmVydGV4Q291bnQsIEJ1ZmZlckNvbnN0cnVjdG9yID0gQXJyYXlCdWZmZXIgKSB7XG5cblx0aWYgKCB2ZXJ0ZXhDb3VudCA+IDY1NTM1ICkge1xuXG5cdFx0cmV0dXJuIG5ldyBVaW50MzJBcnJheSggbmV3IEJ1ZmZlckNvbnN0cnVjdG9yKCA0ICogdmVydGV4Q291bnQgKSApO1xuXG5cdH0gZWxzZSB7XG5cblx0XHRyZXR1cm4gbmV3IFVpbnQxNkFycmF5KCBuZXcgQnVmZmVyQ29uc3RydWN0b3IoIDIgKiB2ZXJ0ZXhDb3VudCApICk7XG5cblx0fVxuXG59XG5cbi8vIGVuc3VyZXMgdGhhdCBhbiBpbmRleCBpcyBwcmVzZW50IG9uIHRoZSBnZW9tZXRyeVxuZXhwb3J0IGZ1bmN0aW9uIGVuc3VyZUluZGV4KCBnZW8sIG9wdGlvbnMgKSB7XG5cblx0aWYgKCAhIGdlby5pbmRleCApIHtcblxuXHRcdGNvbnN0IHZlcnRleENvdW50ID0gZ2VvLmF0dHJpYnV0ZXMucG9zaXRpb24uY291bnQ7XG5cdFx0Y29uc3QgQnVmZmVyQ29uc3RydWN0b3IgPSBvcHRpb25zLnVzZVNoYXJlZEFycmF5QnVmZmVyID8gU2hhcmVkQXJyYXlCdWZmZXIgOiBBcnJheUJ1ZmZlcjtcblx0XHRjb25zdCBpbmRleCA9IGdldEluZGV4QXJyYXkoIHZlcnRleENvdW50LCBCdWZmZXJDb25zdHJ1Y3RvciApO1xuXHRcdGdlby5zZXRJbmRleCggbmV3IEJ1ZmZlckF0dHJpYnV0ZSggaW5kZXgsIDEgKSApO1xuXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgdmVydGV4Q291bnQ7IGkgKysgKSB7XG5cblx0XHRcdGluZGV4WyBpIF0gPSBpO1xuXG5cdFx0fVxuXG5cdH1cblxufVxuXG4vLyBDb21wdXRlcyB0aGUgc2V0IG9mIHsgb2Zmc2V0LCBjb3VudCB9IHJhbmdlcyB3aGljaCBuZWVkIGluZGVwZW5kZW50IEJWSCByb290cy4gRWFjaFxuLy8gcmVnaW9uIGluIHRoZSBnZW9tZXRyeSBpbmRleCB0aGF0IGJlbG9uZ3MgdG8gYSBkaWZmZXJlbnQgc2V0IG9mIG1hdGVyaWFsIGdyb3VwcyByZXF1aXJlc1xuLy8gYSBzZXBhcmF0ZSBCVkggcm9vdCwgc28gdGhhdCB0cmlhbmdsZXMgaW5kaWNlcyBiZWxvbmdpbmcgdG8gb25lIGdyb3VwIG5ldmVyIGdldCBzd2FwcGVkXG4vLyB3aXRoIHRyaWFuZ2xlIGluZGljZXMgYmVsb25ncyB0byBhbm90aGVyIGdyb3VwLiBGb3IgZXhhbXBsZSwgaWYgdGhlIGdyb3VwcyB3ZXJlIGxpa2UgdGhpczpcbi8vXG4vLyBbLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLV1cbi8vIHxfX19fX19fX19fX19fX19fX198XG4vLyAgIGcwID0gWzAsIDIwXSAgfF9fX19fX19fX19fX19fX19fX19fX198fF9fX19fX19fX19fX19fX19fX19fX3xcbi8vICAgICAgICAgICAgICAgICAgICAgIGcxID0gWzE2LCA0MF0gICAgICAgICAgIGcyID0gWzQxLCA2MF1cbi8vXG4vLyB3ZSB3b3VsZCBuZWVkIGZvdXIgQlZIIHJvb3RzOiBbMCwgMTVdLCBbMTYsIDIwXSwgWzIxLCA0MF0sIFs0MSwgNjBdLlxuZnVuY3Rpb24gZ2V0RnVsbFByaW1pdGl2ZVJhbmdlKCBnZW8sIHJhbmdlLCBzdHJpZGUgKSB7XG5cblx0Y29uc3QgcHJpbWl0aXZlQ291bnQgPSBnZXRWZXJ0ZXhDb3VudCggZ2VvICkgLyBzdHJpZGU7XG5cdGNvbnN0IGRyYXdSYW5nZSA9IHJhbmdlID8gcmFuZ2UgOiBnZW8uZHJhd1JhbmdlO1xuXHRjb25zdCBzdGFydCA9IGRyYXdSYW5nZS5zdGFydCAvIHN0cmlkZTtcblx0Y29uc3QgZW5kID0gKCBkcmF3UmFuZ2Uuc3RhcnQgKyBkcmF3UmFuZ2UuY291bnQgKSAvIHN0cmlkZTtcblxuXHRjb25zdCBvZmZzZXQgPSBNYXRoLm1heCggMCwgc3RhcnQgKTtcblx0Y29uc3QgY291bnQgPSBNYXRoLm1pbiggcHJpbWl0aXZlQ291bnQsIGVuZCApIC0gb2Zmc2V0O1xuXHRyZXR1cm4ge1xuXHRcdG9mZnNldDogTWF0aC5mbG9vciggb2Zmc2V0ICksXG5cdFx0Y291bnQ6IE1hdGguZmxvb3IoIGNvdW50ICksXG5cdH07XG5cbn1cblxuZnVuY3Rpb24gZ2V0UHJpbWl0aXZlR3JvdXBSYW5nZXMoIGdlbywgc3RyaWRlICkge1xuXG5cdHJldHVybiBnZW8uZ3JvdXBzLm1hcCggZ3JvdXAgPT4gKCB7XG5cdFx0b2Zmc2V0OiBncm91cC5zdGFydCAvIHN0cmlkZSxcblx0XHRjb3VudDogZ3JvdXAuY291bnQgLyBzdHJpZGUsXG5cdH0gKSk7XG5cbn1cblxuLy8gRnVuY3Rpb24gdGhhdCBleHRyYWN0cyBhIHNldCBvZiBtdXR1YWxseSBleGNsdXNpdmUgcmFuZ2VzIHJlcHJlc2VudGluZyB0aGUgcHJpbWl0aXZlcyBiZWluZ1xuLy8gZHJhd24gYXMgZGV0ZXJtaW5lZCBieSB0aGUgZ2VvbWV0cnkgZ3JvdXBzLCBkcmF3IHJhbmdlLCBhbmQgdXNlciBzcGVjaWZpZWQgcmFuZ2VcbmV4cG9ydCBmdW5jdGlvbiBnZXRSb290UHJpbWl0aXZlUmFuZ2VzKCBnZW8sIHJhbmdlLCBzdHJpZGUgKSB7XG5cblx0Y29uc3QgZHJhd1JhbmdlID0gZ2V0RnVsbFByaW1pdGl2ZVJhbmdlKCBnZW8sIHJhbmdlLCBzdHJpZGUgKTtcblx0Y29uc3QgcHJpbWl0aXZlUmFuZ2VzID0gZ2V0UHJpbWl0aXZlR3JvdXBSYW5nZXMoIGdlbywgc3RyaWRlICk7XG5cdGlmICggISBwcmltaXRpdmVSYW5nZXMubGVuZ3RoICkge1xuXG5cdFx0cmV0dXJuIFsgZHJhd1JhbmdlIF07XG5cblx0fVxuXG5cdGNvbnN0IHJhbmdlcyA9IFtdO1xuXHRjb25zdCBkcmF3UmFuZ2VTdGFydCA9IGRyYXdSYW5nZS5vZmZzZXQ7XG5cdGNvbnN0IGRyYXdSYW5nZUVuZCA9IGRyYXdSYW5nZS5vZmZzZXQgKyBkcmF3UmFuZ2UuY291bnQ7XG5cblx0Ly8gQ3JlYXRlIGV2ZW50cyBmb3IgZ3JvdXAgYm91bmRhcmllc1xuXHRjb25zdCBwcmltaXRpdmVDb3VudCA9IGdldFZlcnRleENvdW50KCBnZW8gKSAvIHN0cmlkZTtcblx0Y29uc3QgZXZlbnRzID0gW107XG5cdGZvciAoIGNvbnN0IGdyb3VwIG9mIHByaW1pdGl2ZVJhbmdlcyApIHtcblxuXHRcdC8vIEFjY291bnQgZm9yIGNhc2VzIHdoZXJlIGdyb3VwIHNpemUgaXMgc2V0IHRvIEluZmluaXR5XG5cdFx0Y29uc3QgeyBvZmZzZXQsIGNvdW50IH0gPSBncm91cDtcblx0XHRjb25zdCBncm91cFN0YXJ0ID0gb2Zmc2V0O1xuXHRcdGNvbnN0IGdyb3VwQ291bnQgPSBpc0Zpbml0ZSggY291bnQgKSA/IGNvdW50IDogKCBwcmltaXRpdmVDb3VudCAtIG9mZnNldCApO1xuXHRcdGNvbnN0IGdyb3VwRW5kID0gKCBvZmZzZXQgKyBncm91cENvdW50ICk7XG5cblx0XHQvLyBPbmx5IGFkZCBldmVudHMgaWYgdGhlIGdyb3VwIGludGVyc2VjdHMgd2l0aCB0aGUgZHJhdyByYW5nZVxuXHRcdGlmICggZ3JvdXBTdGFydCA8IGRyYXdSYW5nZUVuZCAmJiBncm91cEVuZCA+IGRyYXdSYW5nZVN0YXJ0ICkge1xuXG5cdFx0XHRldmVudHMucHVzaCggeyBwb3M6IE1hdGgubWF4KCBkcmF3UmFuZ2VTdGFydCwgZ3JvdXBTdGFydCApLCBpc1N0YXJ0OiB0cnVlIH0gKTtcblx0XHRcdGV2ZW50cy5wdXNoKCB7IHBvczogTWF0aC5taW4oIGRyYXdSYW5nZUVuZCwgZ3JvdXBFbmQgKSwgaXNTdGFydDogZmFsc2UgfSApO1xuXG5cdFx0fVxuXG5cdH1cblxuXHQvLyBTb3J0IGV2ZW50cyBieSBwb3NpdGlvbiwgd2l0aCAnZW5kJyBldmVudHMgYmVmb3JlICdzdGFydCcgZXZlbnRzIGF0IHRoZSBzYW1lIHBvc2l0aW9uXG5cdGV2ZW50cy5zb3J0KCAoIGEsIGIgKSA9PiB7XG5cblx0XHRpZiAoIGEucG9zICE9PSBiLnBvcyApIHtcblxuXHRcdFx0cmV0dXJuIGEucG9zIC0gYi5wb3M7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRyZXR1cm4gYS50eXBlID09PSAnZW5kJyA/IC0gMSA6IDE7XG5cblx0XHR9XG5cblx0fSApO1xuXG5cdC8vIHN3ZWVwIHRocm91Z2ggZXZlbnRzIGFuZCBjcmVhdGUgcmFuZ2VzIHdoZXJlIGFjdGl2ZUdyb3VwcyA+IDBcblx0bGV0IGFjdGl2ZUdyb3VwcyA9IDA7XG5cdGxldCBsYXN0UG9zID0gbnVsbDtcblx0Zm9yICggY29uc3QgZXZlbnQgb2YgZXZlbnRzICkge1xuXG5cdFx0Y29uc3QgbmV3UG9zID0gZXZlbnQucG9zO1xuXHRcdGlmICggYWN0aXZlR3JvdXBzICE9PSAwICYmIG5ld1BvcyAhPT0gbGFzdFBvcyApIHtcblxuXHRcdFx0cmFuZ2VzLnB1c2goIHtcblx0XHRcdFx0b2Zmc2V0OiBsYXN0UG9zLFxuXHRcdFx0XHRjb3VudDogbmV3UG9zIC0gbGFzdFBvcyxcblx0XHRcdH0gKTtcblxuXHRcdH1cblxuXHRcdGFjdGl2ZUdyb3VwcyArPSBldmVudC5pc1N0YXJ0ID8gMSA6IC0gMTtcblx0XHRsYXN0UG9zID0gbmV3UG9zO1xuXG5cdH1cblxuXHRyZXR1cm4gcmFuZ2VzO1xuXG59XG4iLCAiLyoqIEBpbXBvcnQgeyBCdWZmZXJHZW9tZXRyeSwgU3BoZXJlLCBCb3gzLCBJbnRlcnNlY3Rpb24sIE1hdGVyaWFsLCBPYmplY3QzRCwgUmF5Y2FzdGVyIH0gZnJvbSAndGhyZWUnICovXG4vKiogQGltcG9ydCB7IEV4dGVuZGVkVHJpYW5nbGUgfSBmcm9tICcuLi9tYXRoL0V4dGVuZGVkVHJpYW5nbGUuanMnICovXG4vKiogQGltcG9ydCB7IEludGVyc2VjdHNCb3VuZHNDYWxsYmFjaywgSW50ZXJzZWN0c1JhbmdlQ2FsbGJhY2ssIEJvdW5kc1RyYXZlcnNlT3JkZXJDYWxsYmFjaywgSW50ZXJzZWN0c1Jhbmdlc0NhbGxiYWNrIH0gZnJvbSAnLi9CVkguanMnICovXG5pbXBvcnQgeyBCdWZmZXJBdHRyaWJ1dGUsIEZyb250U2lkZSwgUmF5LCBWZWN0b3IzLCBNYXRyaXg0IH0gZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgU0tJUF9HRU5FUkFUSU9OLCBCWVRFU19QRVJfTk9ERSwgVUlOVDMyX1BFUl9OT0RFLCBGTE9BVDMyX0VQU0lMT04gfSBmcm9tICcuL0NvbnN0YW50cy5qcyc7XG5pbXBvcnQgeyBPcmllbnRlZEJveCB9IGZyb20gJy4uL21hdGgvT3JpZW50ZWRCb3guanMnO1xuaW1wb3J0IHsgRXh0ZW5kZWRUcmlhbmdsZVBvb2wgfSBmcm9tICcuLi91dGlscy9FeHRlbmRlZFRyaWFuZ2xlUG9vbC5qcyc7XG5pbXBvcnQgeyBjbG9zZXN0UG9pbnRUb1BvaW50IH0gZnJvbSAnLi9jYXN0L2Nsb3Nlc3RQb2ludFRvUG9pbnQuanMnO1xuaW1wb3J0IHsgSVNfTEVBRiB9IGZyb20gJy4vdXRpbHMvbm9kZUJ1ZmZlclV0aWxzLmpzJztcblxuaW1wb3J0IHsgaXRlcmF0ZU92ZXJUcmlhbmdsZXMgfSBmcm9tICcuL3V0aWxzL2l0ZXJhdGlvblV0aWxzLmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyByZWZpdCB9IGZyb20gJy4vY2FzdC9yZWZpdC5nZW5lcmF0ZWQuanMnO1xuaW1wb3J0IHsgcmF5Y2FzdCB9IGZyb20gJy4vY2FzdC9yYXljYXN0LmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyByYXljYXN0Rmlyc3QgfSBmcm9tICcuL2Nhc3QvcmF5Y2FzdEZpcnN0LmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyBpbnRlcnNlY3RzR2VvbWV0cnkgfSBmcm9tICcuL2Nhc3QvaW50ZXJzZWN0c0dlb21ldHJ5LmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyBjbG9zZXN0UG9pbnRUb0dlb21ldHJ5IH0gZnJvbSAnLi9jYXN0L2Nsb3Nlc3RQb2ludFRvR2VvbWV0cnkuZ2VuZXJhdGVkLmpzJztcblxuaW1wb3J0IHsgaXRlcmF0ZU92ZXJUcmlhbmdsZXNfaW5kaXJlY3QgfSBmcm9tICcuL3V0aWxzL2l0ZXJhdGlvblV0aWxzX2luZGlyZWN0LmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyByZWZpdF9pbmRpcmVjdCB9IGZyb20gJy4vY2FzdC9yZWZpdF9pbmRpcmVjdC5nZW5lcmF0ZWQuanMnO1xuaW1wb3J0IHsgcmF5Y2FzdF9pbmRpcmVjdCB9IGZyb20gJy4vY2FzdC9yYXljYXN0X2luZGlyZWN0LmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyByYXljYXN0Rmlyc3RfaW5kaXJlY3QgfSBmcm9tICcuL2Nhc3QvcmF5Y2FzdEZpcnN0X2luZGlyZWN0LmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyBpbnRlcnNlY3RzR2VvbWV0cnlfaW5kaXJlY3QgfSBmcm9tICcuL2Nhc3QvaW50ZXJzZWN0c0dlb21ldHJ5X2luZGlyZWN0LmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyBjbG9zZXN0UG9pbnRUb0dlb21ldHJ5X2luZGlyZWN0IH0gZnJvbSAnLi9jYXN0L2Nsb3Nlc3RQb2ludFRvR2VvbWV0cnlfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IHNldFRyaWFuZ2xlIH0gZnJvbSAnLi4vdXRpbHMvVHJpYW5nbGVVdGlsaXRpZXMuanMnO1xuaW1wb3J0IHsgY29udmVydFJheWNhc3RJbnRlcnNlY3QgfSBmcm9tICcuLi91dGlscy9HZW9tZXRyeVJheUludGVyc2VjdFV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBHZW9tZXRyeUJWSCB9IGZyb20gJy4vR2VvbWV0cnlCVkguanMnO1xuXG5jb25zdCBfb2JiID0gLyogQF9fUFVSRV9fICovIG5ldyBPcmllbnRlZEJveCgpO1xuY29uc3QgX3JheSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgUmF5KCk7XG5jb25zdCBfZGlyZWN0aW9uID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCBfaW52ZXJzZU1hdHJpeCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTWF0cml4NCgpO1xuY29uc3QgX3dvcmxkU2NhbGUgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IF9nZXR0ZXJzID0gWyAnZ2V0WCcsICdnZXRZJywgJ2dldFonIF07XG5cbi8qKlxuICogQGNhbGxiYWNrIEludGVyc2VjdHNUcmlhbmdsZUNhbGxiYWNrXG4gKiBAcGFyYW0ge0V4dGVuZGVkVHJpYW5nbGV9IHRyaWFuZ2xlIC0gVGhlIHRyaWFuZ2xlIHByaW1pdGl2ZSBpbiBsb2NhbCBzcGFjZS5cbiAqIEBwYXJhbSB7bnVtYmVyfSB0cmlhbmdsZUluZGV4IC0gVGhlIGluZGV4IG9mIHRoZSB0cmlhbmdsZSBpbiB0aGUgZ2VvbWV0cnkuXG4gKiBAcGFyYW0ge2Jvb2xlYW59IGNvbnRhaW5lZCAtIFdoZXRoZXIgdGhlIG5vZGUgYm91bmRzIGFyZSBmdWxseSBjb250YWluZWQgYnkgdGhlIHF1ZXJ5IHNoYXBlLlxuICogQHBhcmFtIHtudW1iZXJ9IGRlcHRoIC0gVGhlIGRlcHRoIG9mIHRoZSBub2RlIGluIHRoZSB0cmVlLlxuICogQHJldHVybnMge2Jvb2xlYW59IFJldHVybiBgdHJ1ZWAgdG8gc3RvcCB0cmF2ZXJzYWwuXG4gKi9cblxuLyoqXG4gKiBAY2FsbGJhY2sgSW50ZXJzZWN0c1RyaWFuZ2xlc0NhbGxiYWNrXG4gKiBAcGFyYW0ge0V4dGVuZGVkVHJpYW5nbGV9IHRyaWFuZ2xlMSAtIFRyaWFuZ2xlIGZyb20gdGhpcyBCVkggaW4gbG9jYWwgc3BhY2UuXG4gKiBAcGFyYW0ge0V4dGVuZGVkVHJpYW5nbGV9IHRyaWFuZ2xlMiAtIFRyaWFuZ2xlIGZyb20gYG90aGVyQnZoYCwgdHJhbnNmb3JtZWQgaW50byBsb2NhbCBzcGFjZS5cbiAqIEBwYXJhbSB7bnVtYmVyfSB0cmlhbmdsZUluZGV4MSAtIFRyaWFuZ2xlIGluZGV4IGluIHRoZSBmaXJzdCBnZW9tZXRyeS5cbiAqIEBwYXJhbSB7bnVtYmVyfSB0cmlhbmdsZUluZGV4MiAtIFRyaWFuZ2xlIGluZGV4IGluIHRoZSBzZWNvbmQgZ2VvbWV0cnkuXG4gKiBAcGFyYW0ge251bWJlcn0gZGVwdGgxIC0gRGVwdGggb2YgdGhlIG5vZGUgaW4gdGhlIGZpcnN0IEJWSC5cbiAqIEBwYXJhbSB7bnVtYmVyfSBub2RlSW5kZXgxIC0gTm9kZSBpbmRleCBpbiB0aGUgZmlyc3QgQlZILlxuICogQHBhcmFtIHtudW1iZXJ9IGRlcHRoMiAtIERlcHRoIG9mIHRoZSBub2RlIGluIHRoZSBzZWNvbmQgQlZILlxuICogQHBhcmFtIHtudW1iZXJ9IG5vZGVJbmRleDIgLSBOb2RlIGluZGV4IGluIHRoZSBzZWNvbmQgQlZILlxuICogQHJldHVybnMge2Jvb2xlYW59IFJldHVybiBgdHJ1ZWAgdG8gc3RvcCB0cmF2ZXJzYWwuXG4gKi9cblxuLyoqXG4gKiBQbGFpbi1vYmplY3QgcmVwcmVzZW50YXRpb24gb2YgYSBgTWVzaEJWSGAgcHJvZHVjZWQgYnkgYE1lc2hCVkguc2VyaWFsaXplYCBhbmRcbiAqIGNvbnN1bWVkIGJ5IGBNZXNoQlZILmRlc2VyaWFsaXplYC4gU3VpdGFibGUgZm9yIHRyYW5zZmVyIGFjcm9zcyBXZWJXb3JrZXIgYm91bmRhcmllc1xuICogb3Igc3RvcmFnZSwgd2l0aCBvcHRpb25hbCBidWZmZXIgc2hhcmluZyB2aWEgYFNoYXJlZEFycmF5QnVmZmVyYC5cbiAqXG4gKiBAdHlwZWRlZiB7T2JqZWN0fSBTZXJpYWxpemVkQlZIXG4gKiBAcHJvcGVydHkge0FycmF5PEFycmF5QnVmZmVyPn0gcm9vdHMgLSBCVkggcm9vdCBub2RlIGJ1ZmZlcnMuXG4gKiBAcHJvcGVydHkge0ludDMyQXJyYXl8VWludDMyQXJyYXl8VWludDE2QXJyYXl8bnVsbH0gaW5kZXggLSBTZXJpYWxpemVkIGdlb21ldHJ5IGluZGV4IGJ1ZmZlci5cbiAqIEBwcm9wZXJ0eSB7VWludDMyQXJyYXl8VWludDE2QXJyYXl8bnVsbH0gaW5kaXJlY3RCdWZmZXIgLSBJbmRpcmVjdCBwcmltaXRpdmUgaW5kZXggYnVmZmVyLCBvciBgbnVsbGBcbiAqICAgaWYgdGhlIEJWSCB3YXMgbm90IGJ1aWx0IGluIGluZGlyZWN0IG1vZGUuXG4gKi9cblxuLyoqXG4gKiBAdHlwZWRlZiB7T2JqZWN0fSBIaXRQb2ludEluZm9cbiAqIEBwcm9wZXJ0eSB7VmVjdG9yM30gcG9pbnQgLSBUaGUgY2xvc2VzdCBwb2ludCBvbiB0aGUgbWVzaCBzdXJmYWNlLlxuICogQHByb3BlcnR5IHtudW1iZXJ9IGRpc3RhbmNlIC0gRGlzdGFuY2UgZnJvbSB0aGUgcXVlcnkgcG9pbnQgdG8gdGhlIGNsb3Nlc3QgcG9pbnQuXG4gKiBAcHJvcGVydHkge251bWJlcn0gZmFjZUluZGV4IC0gSW5kZXggb2YgdGhlIHRyaWFuZ2xlIGNvbnRhaW5pbmcgdGhlIGNsb3Nlc3QgcG9pbnQuIENhbiBiZVxuICogICBwYXNzZWQgdG8gYGdldFRyaWFuZ2xlSGl0UG9pbnRJbmZvYCB0byByZXRyaWV2ZSBVViwgbm9ybWFsLCBhbmQgbWF0ZXJpYWwgaW5kZXguXG4gKi9cblxuLyoqXG4gKiBUaGUgTWVzaEJWSCBnZW5lcmF0aW9uIHByb2Nlc3MgbW9kaWZpZXMgdGhlIGdlb21ldHJ5J3MgaW5kZXggYnVmZmVyQXR0cmlidXRlIGluIHBsYWNlIHRvIHNhdmVcbiAqIG1lbW9yeS4gVGhlIEJWSCBjb25zdHJ1Y3Rpb24gd2lsbCB1c2UgdGhlIGdlb21ldHJ5J3MgYm91bmRpbmdCb3ggaWYgaXQgZXhpc3RzIG9yIHNldCBpdCBpZiBpdFxuICogZG9lcyBub3QuIFRoZSBCVkggd2lsbCBubyBsb25nZXIgd29yayBjb3JyZWN0bHkgaWYgdGhlIGluZGV4IGJ1ZmZlciBpcyBtb2RpZmllZC5cbiAqXG4gKiBPbmx5IHRyaWFuZ2xlcyB3aXRoaW4gdGhlIGdlb21ldHJ5J3MgZHJhdyByYW5nZSAob3IgcHJvdmlkZWQgYHJhbmdlYCBvcHRpb24pIGFyZSBpbmNsdWRlZCBpbiB0aGVcbiAqIEJWSC4gV2hlbiBhIGdlb21ldHJ5IGhhcyBtdWx0aXBsZSBncm91cHMsIG9ubHkgdHJpYW5nbGVzIHdpdGhpbiB0aGUgZGVmaW5lZCBncm91cCByYW5nZXMgYXJlXG4gKiBpbmNsdWRlZC4gVHJpYW5nbGVzIGluIGdhcHMgYmV0d2VlbiBncm91cHMgYXJlIGV4Y2x1ZGVkLlxuICpcbiAqIE5vdGUgdGhhdCBhbGwgcXVlcnkgZnVuY3Rpb25zIGV4cGVjdCBhcmd1bWVudHMgaW4gbG9jYWwgc3BhY2Ugb2YgdGhlIEJWSCBhbmQgcmV0dXJuIHJlc3VsdHMgaW5cbiAqIGxvY2FsIHNwYWNlLCBhcyB3ZWxsLiBJZiB3b3JsZCBzcGFjZSByZXN1bHRzIGFyZSBuZWVkZWQgdGhleSBtdXN0IGJlIHRyYW5zZm9ybWVkIGludG8gd29ybGQgc3BhY2VcbiAqIHVzaW5nIGBvYmplY3QubWF0cml4V29ybGRgLlxuICpcbiAqIEBwYXJhbSB7QnVmZmVyR2VvbWV0cnl9IGdlb21ldHJ5XG4gKiBAcGFyYW0ge09iamVjdH0gW29wdGlvbnNdIC0gU2FtZSBvcHRpb25zIGFzIHtAbGluayBHZW9tZXRyeUJWSH0uXG4gKiBAZXh0ZW5kcyBHZW9tZXRyeUJWSFxuICovXG5leHBvcnQgY2xhc3MgTWVzaEJWSCBleHRlbmRzIEdlb21ldHJ5QlZIIHtcblxuXHQvKipcblx0ICogR2VuZXJhdGVzIGEgcmVwcmVzZW50YXRpb24gb2YgdGhlIGNvbXBsZXRlIGJvdW5kcyB0cmVlIGFuZCB0aGUgZ2VvbWV0cnkgaW5kZXggYnVmZmVyIHdoaWNoXG5cdCAqIGNhbiBiZSB1c2VkIHRvIHJlY3JlYXRlIGEgYm91bmRzIHRyZWUgdXNpbmcgdGhlIGBkZXNlcmlhbGl6ZWAgZnVuY3Rpb24uIFRoZSBgc2VyaWFsaXplYCBhbmRcblx0ICogYGRlc2VyaWFsaXplYCBmdW5jdGlvbnMgY2FuIGJlIHVzZWQgdG8gZ2VuZXJhdGUgYSBNZXNoQlZIIGFzeW5jaHJvbm91c2x5IGluIGEgYmFja2dyb3VuZCB3ZWJcblx0ICogd29ya2VyIHRvIHByZXZlbnQgdGhlIG1haW4gdGhyZWFkIGZyb20gc3R1dHRlcmluZy4gVGhlIEJWSCByb290cyBidWZmZXIgc3RvcmVkIGluIHRoZVxuXHQgKiBzZXJpYWxpemVkIHJlcHJlc2VudGF0aW9uIGFyZSB0aGUgc2FtZSBhcyB0aGUgb25lcyB1c2VkIGJ5IHRoZSBvcmlnaW5hbCBCVkggc28gdGhleSBzaG91bGRcblx0ICogbm90IGJlIG1vZGlmaWVkLiBJZiBgU2hhcmVkQXJyYXlCdWZmZXJzYCBhcmUgdXNlZCB0aGVuIHRoZSBzYW1lIEJWSCBtZW1vcnkgY2FuIGJlIHVzZWQgZm9yXG5cdCAqIG11bHRpcGxlIEJWSCBpbiBtdWx0aXBsZSBXZWJXb3JrZXJzLlxuXHQgKlxuXHQgKiBAc3RhdGljXG5cdCAqIEBwYXJhbSB7TWVzaEJWSH0gYnZoIC0gVGhlIEJWSCB0byBzZXJpYWxpemUuXG5cdCAqIEBwYXJhbSB7T2JqZWN0fSBbb3B0aW9uc11cblx0ICogQHBhcmFtIHtib29sZWFufSBbb3B0aW9ucy5jbG9uZUJ1ZmZlcnM9dHJ1ZV0gLSBJZiBgdHJ1ZWAsIHRoZSBpbmRleCBhbmQgQlZIIHJvb3QgYnVmZmVyc1xuXHQgKiAgIGFyZSBjbG9uZWQgc28gdGhlIHNlcmlhbGl6ZWQgZGF0YSBpcyBpbmRlcGVuZGVudCBvZiB0aGUgbGl2ZSBCVkguXG5cdCAqIEByZXR1cm5zIHtTZXJpYWxpemVkQlZIfVxuXHQgKi9cblx0c3RhdGljIHNlcmlhbGl6ZSggYnZoLCBvcHRpb25zID0ge30gKSB7XG5cblx0XHRvcHRpb25zID0ge1xuXHRcdFx0Y2xvbmVCdWZmZXJzOiB0cnVlLFxuXHRcdFx0Li4ub3B0aW9ucyxcblx0XHR9O1xuXG5cdFx0Y29uc3QgZ2VvbWV0cnkgPSBidmguZ2VvbWV0cnk7XG5cdFx0Y29uc3Qgcm9vdERhdGEgPSBidmguX3Jvb3RzO1xuXHRcdGNvbnN0IGluZGlyZWN0QnVmZmVyID0gYnZoLl9pbmRpcmVjdEJ1ZmZlcjtcblx0XHRjb25zdCBpbmRleEF0dHJpYnV0ZSA9IGdlb21ldHJ5LmdldEluZGV4KCk7XG5cdFx0Y29uc3QgcmVzdWx0ID0ge1xuXHRcdFx0dmVyc2lvbjogMSxcblx0XHRcdHJvb3RzOiBudWxsLFxuXHRcdFx0aW5kZXg6IG51bGwsXG5cdFx0XHRpbmRpcmVjdEJ1ZmZlcjogbnVsbCxcblx0XHR9O1xuXHRcdGlmICggb3B0aW9ucy5jbG9uZUJ1ZmZlcnMgKSB7XG5cblx0XHRcdHJlc3VsdC5yb290cyA9IHJvb3REYXRhLm1hcCggcm9vdCA9PiByb290LnNsaWNlKCkgKTtcblx0XHRcdHJlc3VsdC5pbmRleCA9IGluZGV4QXR0cmlidXRlID8gaW5kZXhBdHRyaWJ1dGUuYXJyYXkuc2xpY2UoKSA6IG51bGw7XG5cdFx0XHRyZXN1bHQuaW5kaXJlY3RCdWZmZXIgPSBpbmRpcmVjdEJ1ZmZlciA/IGluZGlyZWN0QnVmZmVyLnNsaWNlKCkgOiBudWxsO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0cmVzdWx0LnJvb3RzID0gcm9vdERhdGE7XG5cdFx0XHRyZXN1bHQuaW5kZXggPSBpbmRleEF0dHJpYnV0ZSA/IGluZGV4QXR0cmlidXRlLmFycmF5IDogbnVsbDtcblx0XHRcdHJlc3VsdC5pbmRpcmVjdEJ1ZmZlciA9IGluZGlyZWN0QnVmZmVyO1xuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHJlc3VsdDtcblxuXHR9XG5cblx0LyoqXG5cdCAqIFJldHVybnMgYSBuZXcgTWVzaEJWSCBpbnN0YW5jZSBmcm9tIHRoZSBzZXJpYWxpemVkIGRhdGEuIGBnZW9tZXRyeWAgaXMgdGhlIGdlb21ldHJ5IHVzZWRcblx0ICogdG8gZ2VuZXJhdGUgdGhlIG9yaWdpbmFsIEJWSCBgZGF0YWAgd2FzIGRlcml2ZWQgZnJvbS4gVGhlIHJvb3QgYnVmZmVycyBzdG9yZWQgaW4gYGRhdGFgXG5cdCAqIGFyZSBzZXQgZGlyZWN0bHkgb24gdGhlIG5ldyBCVkggc28gdGhlIG1lbW9yeSBpcyBzaGFyZWQuXG5cdCAqXG5cdCAqIEBzdGF0aWNcblx0ICogQHBhcmFtIHtTZXJpYWxpemVkQlZIfSBkYXRhIC0gU2VyaWFsaXplZCBCVkggZGF0YS5cblx0ICogQHBhcmFtIHtCdWZmZXJHZW9tZXRyeX0gZ2VvbWV0cnkgLSBUaGUgZ2VvbWV0cnkgdGhlIEJWSCB3YXMgb3JpZ2luYWxseSBidWlsdCBmcm9tLlxuXHQgKiBAcGFyYW0ge09iamVjdH0gW29wdGlvbnNdXG5cdCAqIEBwYXJhbSB7Ym9vbGVhbn0gW29wdGlvbnMuc2V0SW5kZXg9dHJ1ZV0gLSBJZiBgdHJ1ZWAsIHNldHMgYGdlb21ldHJ5LmluZGV4YCBmcm9tIHRoZVxuXHQgKiAgIHNlcmlhbGl6ZWQgaW5kZXggYnVmZmVyIChjcmVhdGluZyBvbmUgaWYgbm9uZSBleGlzdHMpLlxuXHQgKiBAcmV0dXJucyB7TWVzaEJWSH1cblx0ICovXG5cdHN0YXRpYyBkZXNlcmlhbGl6ZSggZGF0YSwgZ2VvbWV0cnksIG9wdGlvbnMgPSB7fSApIHtcblxuXHRcdG9wdGlvbnMgPSB7XG5cdFx0XHRzZXRJbmRleDogdHJ1ZSxcblx0XHRcdGluZGlyZWN0OiBCb29sZWFuKCBkYXRhLmluZGlyZWN0QnVmZmVyICksXG5cdFx0XHQuLi5vcHRpb25zLFxuXHRcdH07XG5cblx0XHRjb25zdCB7IGluZGV4LCByb290cywgaW5kaXJlY3RCdWZmZXIgfSA9IGRhdGE7XG5cblx0XHQvLyBoYW5kbGUgYmFja3dhcmRzIGNvbXBhdGliaWxpdHkgYnkgZml4aW5nIHVwIHRoZSBidWZmZXIgcm9vdHNcblx0XHQvLyBzZWUgaXNzdWUgZ2tqb2huc29uL3RocmVlLW1lc2gtYnZoIzc1OVxuXHRcdGlmICggISBkYXRhLnZlcnNpb24gKSB7XG5cblx0XHRcdGNvbnNvbGUud2Fybihcblx0XHRcdFx0J01lc2hCVkguZGVzZXJpYWxpemU6IFNlcmlhbGl6YXRpb24gZm9ybWF0IGhhcyBiZWVuIGNoYW5nZWQgYW5kIHdpbGwgYmUgZml4ZWQgdXAuICcgK1xuXHRcdFx0XHQnSXQgaXMgcmVjb21tZW5kZWQgdG8gcmVnZW5lcmF0ZSBhbnkgc3RvcmVkIHNlcmlhbGl6ZWQgZGF0YS4nXG5cdFx0XHQpO1xuXHRcdFx0Zml4dXBWZXJzaW9uMCggcm9vdHMgKTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IGJ2aCA9IG5ldyBNZXNoQlZIKCBnZW9tZXRyeSwgeyAuLi5vcHRpb25zLCBbIFNLSVBfR0VORVJBVElPTiBdOiB0cnVlIH0gKTtcblx0XHRidmguX3Jvb3RzID0gcm9vdHM7XG5cdFx0YnZoLl9pbmRpcmVjdEJ1ZmZlciA9IGluZGlyZWN0QnVmZmVyIHx8IG51bGw7XG5cblx0XHRpZiAoIG9wdGlvbnMuc2V0SW5kZXggKSB7XG5cblx0XHRcdGNvbnN0IGluZGV4QXR0cmlidXRlID0gZ2VvbWV0cnkuZ2V0SW5kZXgoKTtcblx0XHRcdGlmICggaW5kZXhBdHRyaWJ1dGUgPT09IG51bGwgKSB7XG5cblx0XHRcdFx0Y29uc3QgbmV3SW5kZXggPSBuZXcgQnVmZmVyQXR0cmlidXRlKCBkYXRhLmluZGV4LCAxLCBmYWxzZSApO1xuXHRcdFx0XHRnZW9tZXRyeS5zZXRJbmRleCggbmV3SW5kZXggKTtcblxuXHRcdFx0fSBlbHNlIGlmICggaW5kZXhBdHRyaWJ1dGUuYXJyYXkgIT09IGluZGV4ICkge1xuXG5cdFx0XHRcdGluZGV4QXR0cmlidXRlLmFycmF5LnNldCggaW5kZXggKTtcblx0XHRcdFx0aW5kZXhBdHRyaWJ1dGUubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gYnZoO1xuXG5cdFx0Ly8gY29udmVydCB2ZXJzaW9uIDAgc2VyaWFsaXplZCBkYXRhICh1aW50MzIgaW5kaWNlcykgdG8gdmVyc2lvbiAxIChub2RlIGluZGljZXMpXG5cdFx0ZnVuY3Rpb24gZml4dXBWZXJzaW9uMCggcm9vdHMgKSB7XG5cblx0XHRcdGZvciAoIGxldCByb290SW5kZXggPSAwOyByb290SW5kZXggPCByb290cy5sZW5ndGg7IHJvb3RJbmRleCArKyApIHtcblxuXHRcdFx0XHRjb25zdCByb290ID0gcm9vdHNbIHJvb3RJbmRleCBdO1xuXHRcdFx0XHRjb25zdCB1aW50MzJBcnJheSA9IG5ldyBVaW50MzJBcnJheSggcm9vdCApO1xuXHRcdFx0XHRjb25zdCB1aW50MTZBcnJheSA9IG5ldyBVaW50MTZBcnJheSggcm9vdCApO1xuXG5cdFx0XHRcdC8vIGl0ZXJhdGUgb3ZlciBub2RlcyBhbmQgY29udmVydCByaWdodCBjaGlsZCBvZmZzZXRzXG5cdFx0XHRcdGZvciAoIGxldCBub2RlID0gMCwgbCA9IHJvb3QuYnl0ZUxlbmd0aCAvIEJZVEVTX1BFUl9OT0RFOyBub2RlIDwgbDsgbm9kZSArKyApIHtcblxuXHRcdFx0XHRcdGNvbnN0IG5vZGUzMkluZGV4ID0gVUlOVDMyX1BFUl9OT0RFICogbm9kZTtcblx0XHRcdFx0XHRjb25zdCBub2RlMTZJbmRleCA9IDIgKiBub2RlMzJJbmRleDtcblx0XHRcdFx0XHRpZiAoICEgSVNfTEVBRiggbm9kZTE2SW5kZXgsIHVpbnQxNkFycmF5ICkgKSB7XG5cblx0XHRcdFx0XHRcdC8vIGNvbnZlcnQgYWJzb2x1dGUgcmlnaHQgY2hpbGQgb2Zmc2V0IHRvIHJlbGF0aXZlIG9mZnNldFxuXHRcdFx0XHRcdFx0dWludDMyQXJyYXlbIG5vZGUzMkluZGV4ICsgNiBdID0gdWludDMyQXJyYXlbIG5vZGUzMkluZGV4ICsgNiBdIC8gVUlOVDMyX1BFUl9OT0RFIC0gbm9kZTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHR9XG5cblx0Z2V0IHByaW1pdGl2ZVN0cmlkZSgpIHtcblxuXHRcdHJldHVybiAzO1xuXG5cdH1cblxuXHQvKipcblx0ICogSGVscGVyIGZ1bmN0aW9uIGZvciB1c2Ugd2hlbiBgaW5kaXJlY3RgIGlzIHNldCB0byB0cnVlLiBUaGlzIGZ1bmN0aW9uIHRha2VzIGEgdHJpYW5nbGVcblx0ICogaW5kZXggaW4gdGhlIEJWSCBsYXlvdXQgYW5kIHJldHVybnMgdGhlIGFzc29jaWF0ZWQgdHJpYW5nbGUgaW5kZXggaW4gdGhlIGdlb21ldHJ5IGluZGV4XG5cdCAqIGJ1ZmZlciBvciBwb3NpdGlvbiBhdHRyaWJ1dGUuXG5cdCAqIEB0eXBlIHtmdW5jdGlvbihudW1iZXIpOiBudW1iZXJ9XG5cdCAqIEByZWFkb25seVxuXHQgKi9cblx0Z2V0IHJlc29sdmVUcmlhbmdsZUluZGV4KCkge1xuXG5cdFx0cmV0dXJuIHRoaXMucmVzb2x2ZVByaW1pdGl2ZUluZGV4O1xuXG5cdH1cblxuXHRjb25zdHJ1Y3RvciggZ2VvbWV0cnksIG9wdGlvbnMgPSB7fSApIHtcblxuXHRcdGlmICggb3B0aW9ucy5tYXhMZWFmVHJpcyApIHtcblxuXHRcdFx0Y29uc29sZS53YXJuKCAnTWVzaEJWSDogXCJtYXhMZWFmVHJpc1wiIG9wdGlvbiBoYXMgYmVlbiBkZXByZWNhdGVkLiBVc2UgXCJ0YXJnZXRMZWFmU2l6ZVwiLCBpbnN0ZWFkLicgKTtcblx0XHRcdG9wdGlvbnMgPSB7XG5cdFx0XHRcdC4uLm9wdGlvbnMsXG5cdFx0XHRcdHRhcmdldExlYWZTaXplOiBvcHRpb25zLm1heExlYWZUcmlzLFxuXHRcdFx0fTtcblxuXHRcdH1cblxuXHRcdHN1cGVyKCBnZW9tZXRyeSwgb3B0aW9ucyApO1xuXG5cdH1cblxuXHQvKipcblx0ICogQWRqdXN0cyBhbGwgdHJpYW5nbGUgb2Zmc2V0cyBzdG9yZWQgaW4gdGhlIEJWSCBieSB0aGUgZ2l2ZW4gb2Zmc2V0LiBUaGlzIGlzIHVzZWZ1bCB3aGVuIHRoZVxuXHQgKiB0cmlhbmdsZSBkYXRhIGhhcyBiZWVuIGNvbXBhY3RlZCBvciBzaGlmdGVkIGluIHRoZSBnZW9tZXRyeSBidWZmZXJzIChlLmcuIGluIGBCYXRjaGVkTWVzaGBcblx0ICogd2hlbiBnZW9tZXRyaWVzIGFyZSBjb21wYWN0ZWQgdXNpbmcgdGhlICdvcHRpbWl6ZScgZnVuY3Rpb24gb3IgY29uc3RydWN0aW5nIGEgJ21lcmdlZCcgQlZIKS5cblx0ICogVGhpcyBmdW5jdGlvbiBvbmx5IGFkanVzdHMgdGhlIEJWSCB0byBwb2ludCB0byBkaWZmZXJlbnQgdHJpYW5nbGVzIGluIHRoZSBnZW9tZXRyeS4gVGhlXG5cdCAqIGdlb21ldHJ5J3MgaW5kZXggYnVmZmVyIGFuZC9vciBwb3NpdGlvbiBhdHRyaWJ1dGVzIG11c3QgYmUgdXBkYXRlZCBzZXBhcmF0ZWx5IHRvIG1hdGNoLlxuXHQgKlxuXHQgKiBAcGFyYW0ge251bWJlcn0gb2Zmc2V0XG5cdCAqIEByZXR1cm5zIHt2b2lkfVxuXHQgKi9cblx0Ly8gaW1wbGVtZW50IGFic3RyYWN0IG1ldGhvZHMgZnJvbSBCVkggYmFzZSBjbGFzc1xuXHRzaGlmdFRyaWFuZ2xlT2Zmc2V0cyggb2Zmc2V0ICkge1xuXG5cdFx0cmV0dXJuIHN1cGVyLnNoaWZ0UHJpbWl0aXZlT2Zmc2V0cyggb2Zmc2V0ICk7XG5cblx0fVxuXG5cdC8vIHdyaXRlIHByaW1pdGl2ZSBib3VuZHMgdG8gdGhlIGJ1ZmZlciAtIHVzZWQgb25seSBmb3IgdmFsaWRhdGVCb3VuZHMgYXQgdGhlIG1vbWVudFxuXHR3cml0ZVByaW1pdGl2ZUJvdW5kcyggaSwgdGFyZ2V0QnVmZmVyLCBiYXNlSW5kZXggKSB7XG5cblx0XHRjb25zdCBnZW9tZXRyeSA9IHRoaXMuZ2VvbWV0cnk7XG5cdFx0Y29uc3QgaW5kaXJlY3RCdWZmZXIgPSB0aGlzLl9pbmRpcmVjdEJ1ZmZlcjtcblx0XHRjb25zdCBwb3NBdHRyID0gZ2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblx0XHRjb25zdCBpbmRleCA9IGdlb21ldHJ5LmluZGV4ID8gZ2VvbWV0cnkuaW5kZXguYXJyYXkgOiBudWxsO1xuXG5cdFx0Y29uc3QgdHJpID0gaW5kaXJlY3RCdWZmZXIgPyBpbmRpcmVjdEJ1ZmZlclsgaSBdIDogaTtcblx0XHRjb25zdCB0cmkzID0gdHJpICogMztcblxuXHRcdGxldCBhaSA9IHRyaTMgKyAwO1xuXHRcdGxldCBiaSA9IHRyaTMgKyAxO1xuXHRcdGxldCBjaSA9IHRyaTMgKyAyO1xuXG5cdFx0aWYgKCBpbmRleCApIHtcblxuXHRcdFx0YWkgPSBpbmRleFsgYWkgXTtcblx0XHRcdGJpID0gaW5kZXhbIGJpIF07XG5cdFx0XHRjaSA9IGluZGV4WyBjaSBdO1xuXG5cdFx0fVxuXG5cdFx0Zm9yICggbGV0IGVsID0gMDsgZWwgPCAzOyBlbCArKyApIHtcblxuXHRcdFx0Y29uc3QgYSA9IHBvc0F0dHJbIF9nZXR0ZXJzWyBlbCBdIF0oIGFpICk7XG5cdFx0XHRjb25zdCBiID0gcG9zQXR0clsgX2dldHRlcnNbIGVsIF0gXSggYmkgKTtcblx0XHRcdGNvbnN0IGMgPSBwb3NBdHRyWyBfZ2V0dGVyc1sgZWwgXSBdKCBjaSApO1xuXG5cdFx0XHRsZXQgbWluID0gYTtcblx0XHRcdGlmICggYiA8IG1pbiApIG1pbiA9IGI7XG5cdFx0XHRpZiAoIGMgPCBtaW4gKSBtaW4gPSBjO1xuXG5cdFx0XHRsZXQgbWF4ID0gYTtcblx0XHRcdGlmICggYiA+IG1heCApIG1heCA9IGI7XG5cdFx0XHRpZiAoIGMgPiBtYXggKSBtYXggPSBjO1xuXG5cdFx0XHQvLyBXcml0ZSBpbiBtaW4vbWF4IGZvcm1hdCBbbWlueCwgbWlueSwgbWlueiwgbWF4eCwgbWF4eSwgbWF4el1cblx0XHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgZWwgXSA9IG1pbjtcblx0XHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgZWwgKyAzIF0gPSBtYXg7XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gdGFyZ2V0QnVmZmVyO1xuXG5cdH1cblxuXHQvLyBwcmVjb21wdXRlcyB0aGUgYm91bmRpbmcgYm94IGZvciBlYWNoIHRyaWFuZ2xlOyByZXF1aXJlZCBmb3IgcXVpY2tseSBjYWxjdWxhdGluZyB0cmVlIHNwbGl0cy5cblx0Ly8gcmVzdWx0IGlzIGFuIGFycmF5IG9mIHNpemUgY291bnQgKiA2IHdoZXJlIHRyaWFuZ2xlIGkgbWFwcyB0byBhXG5cdC8vIFt4X2NlbnRlciwgeF9kZWx0YSwgeV9jZW50ZXIsIHlfZGVsdGEsIHpfY2VudGVyLCB6X2RlbHRhXSB0dXBsZSBzdGFydGluZyBhdCBpbmRleCAoaSAtIG9mZnNldCkgKiA2LFxuXHQvLyByZXByZXNlbnRpbmcgdGhlIGNlbnRlciBhbmQgaGFsZi1leHRlbnQgaW4gZWFjaCBkaW1lbnNpb24gb2YgdHJpYW5nbGUgaVxuXHRjb21wdXRlUHJpbWl0aXZlQm91bmRzKCBvZmZzZXQsIGNvdW50LCB0YXJnZXRCdWZmZXIgKSB7XG5cblx0XHRjb25zdCBnZW9tZXRyeSA9IHRoaXMuZ2VvbWV0cnk7XG5cdFx0Y29uc3QgaW5kaXJlY3RCdWZmZXIgPSB0aGlzLl9pbmRpcmVjdEJ1ZmZlcjtcblx0XHRjb25zdCBwb3NBdHRyID0gZ2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblx0XHRjb25zdCBpbmRleCA9IGdlb21ldHJ5LmluZGV4ID8gZ2VvbWV0cnkuaW5kZXguYXJyYXkgOiBudWxsO1xuXHRcdGNvbnN0IG5vcm1hbGl6ZWQgPSBwb3NBdHRyLm5vcm1hbGl6ZWQ7XG5cblx0XHRpZiAoIG9mZnNldCA8IDAgfHwgY291bnQgKyBvZmZzZXQgLSB0YXJnZXRCdWZmZXIub2Zmc2V0ID4gdGFyZ2V0QnVmZmVyLmxlbmd0aCAvIDYgKSB7XG5cblx0XHRcdHRocm93IG5ldyBFcnJvciggJ01lc2hCVkg6IGNvbXB1dGUgdHJpYW5nbGUgYm91bmRzIHJhbmdlIGlzIGludmFsaWQuJyApO1xuXG5cdFx0fVxuXG5cdFx0Ly8gdXNlZCBmb3Igbm9uLW5vcm1hbGl6ZWQgcG9zaXRpb25zXG5cdFx0Y29uc3QgcG9zQXJyID0gcG9zQXR0ci5hcnJheTtcblxuXHRcdC8vIHN1cHBvcnQgZm9yIGFuIGludGVybGVhdmVkIHBvc2l0aW9uIGJ1ZmZlclxuXHRcdGNvbnN0IGJ1ZmZlck9mZnNldCA9IHBvc0F0dHIub2Zmc2V0IHx8IDA7XG5cdFx0bGV0IHN0cmlkZSA9IDM7XG5cdFx0aWYgKCBwb3NBdHRyLmlzSW50ZXJsZWF2ZWRCdWZmZXJBdHRyaWJ1dGUgKSB7XG5cblx0XHRcdHN0cmlkZSA9IHBvc0F0dHIuZGF0YS5zdHJpZGU7XG5cblx0XHR9XG5cblx0XHQvLyB1c2VkIGZvciBub3JtYWxpemVkIHBvc2l0aW9uc1xuXHRcdGNvbnN0IGdldHRlcnMgPSBbICdnZXRYJywgJ2dldFknLCAnZ2V0WicgXTtcblx0XHRjb25zdCB3cml0ZU9mZnNldCA9IHRhcmdldEJ1ZmZlci5vZmZzZXQ7XG5cblx0XHQvLyBpdGVyYXRlIG92ZXIgdGhlIHRyaWFuZ2xlIHJhbmdlXG5cdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IHRyaSA9IGluZGlyZWN0QnVmZmVyID8gaW5kaXJlY3RCdWZmZXJbIGkgXSA6IGk7XG5cdFx0XHRjb25zdCB0cmkzID0gdHJpICogMztcblx0XHRcdGNvbnN0IGJvdW5kc0luZGV4T2Zmc2V0ID0gKCBpIC0gd3JpdGVPZmZzZXQgKSAqIDY7XG5cblx0XHRcdGxldCBhaSA9IHRyaTMgKyAwO1xuXHRcdFx0bGV0IGJpID0gdHJpMyArIDE7XG5cdFx0XHRsZXQgY2kgPSB0cmkzICsgMjtcblxuXHRcdFx0aWYgKCBpbmRleCApIHtcblxuXHRcdFx0XHRhaSA9IGluZGV4WyBhaSBdO1xuXHRcdFx0XHRiaSA9IGluZGV4WyBiaSBdO1xuXHRcdFx0XHRjaSA9IGluZGV4WyBjaSBdO1xuXG5cdFx0XHR9XG5cblx0XHRcdC8vIHdlIGFkZCB0aGUgc3RyaWRlIGFuZCBvZmZzZXQgaGVyZSBzaW5jZSB3ZSBhY2Nlc3MgdGhlIGFycmF5IGRpcmVjdGx5XG5cdFx0XHQvLyBiZWxvdyBmb3IgdGhlIHNha2Ugb2YgcGVyZm9ybWFuY2Vcblx0XHRcdGlmICggISBub3JtYWxpemVkICkge1xuXG5cdFx0XHRcdGFpID0gYWkgKiBzdHJpZGUgKyBidWZmZXJPZmZzZXQ7XG5cdFx0XHRcdGJpID0gYmkgKiBzdHJpZGUgKyBidWZmZXJPZmZzZXQ7XG5cdFx0XHRcdGNpID0gY2kgKiBzdHJpZGUgKyBidWZmZXJPZmZzZXQ7XG5cblx0XHRcdH1cblxuXHRcdFx0Zm9yICggbGV0IGVsID0gMDsgZWwgPCAzOyBlbCArKyApIHtcblxuXHRcdFx0XHRsZXQgYSwgYiwgYztcblxuXHRcdFx0XHRpZiAoIG5vcm1hbGl6ZWQgKSB7XG5cblx0XHRcdFx0XHRhID0gcG9zQXR0clsgZ2V0dGVyc1sgZWwgXSBdKCBhaSApO1xuXHRcdFx0XHRcdGIgPSBwb3NBdHRyWyBnZXR0ZXJzWyBlbCBdIF0oIGJpICk7XG5cdFx0XHRcdFx0YyA9IHBvc0F0dHJbIGdldHRlcnNbIGVsIF0gXSggY2kgKTtcblxuXHRcdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdFx0YSA9IHBvc0FyclsgYWkgKyBlbCBdO1xuXHRcdFx0XHRcdGIgPSBwb3NBcnJbIGJpICsgZWwgXTtcblx0XHRcdFx0XHRjID0gcG9zQXJyWyBjaSArIGVsIF07XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdGxldCBtaW4gPSBhO1xuXHRcdFx0XHRpZiAoIGIgPCBtaW4gKSBtaW4gPSBiO1xuXHRcdFx0XHRpZiAoIGMgPCBtaW4gKSBtaW4gPSBjO1xuXG5cdFx0XHRcdGxldCBtYXggPSBhO1xuXHRcdFx0XHRpZiAoIGIgPiBtYXggKSBtYXggPSBiO1xuXHRcdFx0XHRpZiAoIGMgPiBtYXggKSBtYXggPSBjO1xuXG5cdFx0XHRcdC8vIEluY3JlYXNlIHRoZSBib3VuZHMgc2l6ZSBieSBmbG9hdDMyIGVwc2lsb24gdG8gYXZvaWQgcHJlY2lzaW9uIGVycm9ycyB3aGVuXG5cdFx0XHRcdC8vIGNvbnZlcnRpbmcgdG8gMzIgYml0IGZsb2F0LiBTY2FsZSB0aGUgZXBzaWxvbiBieSB0aGUgc2l6ZSBvZiB0aGUgbnVtYmVycyBiZWluZ1xuXHRcdFx0XHQvLyB3b3JrZWQgd2l0aC5cblx0XHRcdFx0Y29uc3QgaGFsZkV4dGVudHMgPSAoIG1heCAtIG1pbiApIC8gMjtcblx0XHRcdFx0Y29uc3QgZWwyID0gZWwgKiAyO1xuXHRcdFx0XHR0YXJnZXRCdWZmZXJbIGJvdW5kc0luZGV4T2Zmc2V0ICsgZWwyICsgMCBdID0gbWluICsgaGFsZkV4dGVudHM7XG5cdFx0XHRcdHRhcmdldEJ1ZmZlclsgYm91bmRzSW5kZXhPZmZzZXQgKyBlbDIgKyAxIF0gPSBoYWxmRXh0ZW50cyArICggTWF0aC5hYnMoIG1pbiApICsgaGFsZkV4dGVudHMgKSAqIEZMT0FUMzJfRVBTSUxPTjtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHRhcmdldEJ1ZmZlcjtcblxuXHR9XG5cblx0LyoqXG5cdCAqIEEgY29udmVuaWVuY2UgZnVuY3Rpb24gZm9yIHBlcmZvcm1pbmcgYSByYXljYXN0IGJhc2VkIG9uIGEgbWVzaC4gUmVzdWx0cyBhcmUgZm9ybWVkIGxpa2Vcblx0ICogdGhyZWUuanMgcmF5Y2FzdCByZXN1bHRzIGluIHdvcmxkIGZyYW1lLlxuXHQgKlxuXHQgKiBAcGFyYW0ge09iamVjdDNEfSBvYmplY3Rcblx0ICogQHBhcmFtIHtSYXljYXN0ZXJ9IHJheWNhc3RlclxuXHQgKiBAcGFyYW0ge0FycmF5PEludGVyc2VjdGlvbj59IFtpbnRlcnNlY3RzPVtdXVxuXHQgKiBAcmV0dXJucyB7QXJyYXk8SW50ZXJzZWN0aW9uPn1cblx0ICovXG5cdHJheWNhc3RPYmplY3QzRCggb2JqZWN0LCByYXljYXN0ZXIsIGludGVyc2VjdHMgPSBbXSApIHtcblxuXHRcdGNvbnN0IHsgbWF0ZXJpYWwgfSA9IG9iamVjdDtcblx0XHRpZiAoIG1hdGVyaWFsID09PSB1bmRlZmluZWQgKSB7XG5cblx0XHRcdHJldHVybjtcblxuXHRcdH1cblxuXHRcdF9pbnZlcnNlTWF0cml4LmNvcHkoIG9iamVjdC5tYXRyaXhXb3JsZCApLmludmVydCgpO1xuXHRcdF9yYXkuY29weSggcmF5Y2FzdGVyLnJheSApLmFwcGx5TWF0cml4NCggX2ludmVyc2VNYXRyaXggKTtcblxuXHRcdF93b3JsZFNjYWxlLnNldEZyb21NYXRyaXhTY2FsZSggb2JqZWN0Lm1hdHJpeFdvcmxkICk7XG5cdFx0X2RpcmVjdGlvbi5jb3B5KCBfcmF5LmRpcmVjdGlvbiApLm11bHRpcGx5KCBfd29ybGRTY2FsZSApO1xuXG5cdFx0Y29uc3Qgc2NhbGVGYWN0b3IgPSBfZGlyZWN0aW9uLmxlbmd0aCgpO1xuXHRcdGNvbnN0IG5lYXIgPSByYXljYXN0ZXIubmVhciAvIHNjYWxlRmFjdG9yO1xuXHRcdGNvbnN0IGZhciA9IHJheWNhc3Rlci5mYXIgLyBzY2FsZUZhY3RvcjtcblxuXHRcdGlmICggcmF5Y2FzdGVyLmZpcnN0SGl0T25seSA9PT0gdHJ1ZSApIHtcblxuXHRcdFx0bGV0IGhpdCA9IHRoaXMucmF5Y2FzdEZpcnN0KCBfcmF5LCBtYXRlcmlhbCwgbmVhciwgZmFyICk7XG5cdFx0XHRoaXQgPSBjb252ZXJ0UmF5Y2FzdEludGVyc2VjdCggaGl0LCBvYmplY3QsIHJheWNhc3RlciApO1xuXHRcdFx0aWYgKCBoaXQgKSB7XG5cblx0XHRcdFx0aW50ZXJzZWN0cy5wdXNoKCBoaXQgKTtcblxuXHRcdFx0fVxuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0Y29uc3QgaGl0cyA9IHRoaXMucmF5Y2FzdCggX3JheSwgbWF0ZXJpYWwsIG5lYXIsIGZhciApO1xuXHRcdFx0Zm9yICggbGV0IGkgPSAwLCBsID0gaGl0cy5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRcdGNvbnN0IGhpdCA9IGNvbnZlcnRSYXljYXN0SW50ZXJzZWN0KCBoaXRzWyBpIF0sIG9iamVjdCwgcmF5Y2FzdGVyICk7XG5cdFx0XHRcdGlmICggaGl0ICkge1xuXG5cdFx0XHRcdFx0aW50ZXJzZWN0cy5wdXNoKCBoaXQgKTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdHJldHVybiBpbnRlcnNlY3RzO1xuXG5cdH1cblxuXHQvKipcblx0ICogUmVmaXQgdGhlIG5vZGUgYm91bmRzIHRvIHRoZSBjdXJyZW50IHRyaWFuZ2xlIHBvc2l0aW9ucy4gVGhpcyBpcyBxdWlja2VyIHRoYW4gcmVnZW5lcmF0aW5nXG5cdCAqIGEgbmV3IEJWSCBidXQgd2lsbCBub3QgYmUgb3B0aW1hbCBhZnRlciBzaWduaWZpY2FudCBjaGFuZ2VzIHRvIHRoZSB2ZXJ0aWNlcy4gYG5vZGVJbmRpY2VzYFxuXHQgKiBpcyBhIHNldCBvZiBub2RlIGluZGljZXMgKHByb3ZpZGVkIGJ5IHRoZSBgc2hhcGVjYXN0YCBmdW5jdGlvbikgdGhhdCBuZWVkIHRvIGJlIHJlZml0XG5cdCAqIGluY2x1ZGluZyBhbGwgaW50ZXJuYWwgbm9kZXMuXG5cdCAqXG5cdCAqIEBwYXJhbSB7U2V0PG51bWJlcj58QXJyYXk8bnVtYmVyPnxudWxsfSBbbm9kZUluZGljZXM9bnVsbF1cblx0ICovXG5cdHJlZml0KCBub2RlSW5kaWNlcyA9IG51bGwgKSB7XG5cblx0XHRjb25zdCByZWZpdEZ1bmMgPSB0aGlzLmluZGlyZWN0ID8gcmVmaXRfaW5kaXJlY3QgOiByZWZpdDtcblx0XHRyZXR1cm4gcmVmaXRGdW5jKCB0aGlzLCBub2RlSW5kaWNlcyApO1xuXG5cdH1cblxuXHQvKiBDb3JlIENhc3QgRnVuY3Rpb25zICovXG5cblx0LyoqXG5cdCAqIFJldHVybnMgYWxsIHJheWNhc3QgdHJpYW5nbGUgaGl0cyBpbiB1bnNvcnRlZCBvcmRlci4gSXQgaXMgZXhwZWN0ZWQgdGhhdCBgcmF5YCBpcyBpbiB0aGVcblx0ICogZnJhbWUgb2YgdGhlIEJWSCBhbHJlYWR5LiBMaWtld2lzZSB0aGUgcmV0dXJuZWQgcmVzdWx0cyBhcmUgYWxzbyBwcm92aWRlZCBpbiB0aGUgbG9jYWxcblx0ICogZnJhbWUgb2YgdGhlIEJWSC4gVGhlIGBzaWRlYCBpZGVudGlmaWVyIGlzIHVzZWQgdG8gZGV0ZXJtaW5lIHRoZSBzaWRlIHRvIGNoZWNrIHdoZW5cblx0ICogcmF5Y2FzdGluZyBvciBhIG1hdGVyaWFsIHdpdGggdGhlIGdpdmVuIHNpZGUgZmllbGQgY2FuIGJlIHBhc3NlZC4gSWYgYW4gYXJyYXkgb2YgbWF0ZXJpYWxzXG5cdCAqIGlzIHByb3ZpZGVkIHRoZW4gaXQgaXMgZXhwZWN0ZWQgdGhhdCB0aGUgZ2VvbWV0cnkgaGFzIGdyb3VwcyBhbmQgdGhlIGFwcHJvcHJpYXRlIG1hdGVyaWFsXG5cdCAqIHNpZGUgaXMgdXNlZCBwZXIgZ3JvdXAuXG5cdCAqXG5cdCAqIE5vdGUgdGhhdCB1bmxpa2UgdGhyZWUuanMnIFJheWNhc3RlciByZXN1bHRzIHRoZSBwb2ludHMgYW5kIGRpc3RhbmNlcyBpbiB0aGUgaW50ZXJzZWN0aW9uc1xuXHQgKiByZXR1cm5lZCBmcm9tIHRoaXMgZnVuY3Rpb24gYXJlIHJlbGF0aXZlIHRvIHRoZSBsb2NhbCBmcmFtZSBvZiB0aGUgTWVzaEJWSC4gV2hlbiB1c2luZyB0aGVcblx0ICogYGFjY2VsZXJhdGVkUmF5Y2FzdGAgZnVuY3Rpb24gYXMgYW4gb3ZlcnJpZGUgZm9yIGBNZXNoLnJheWNhc3RgIHRoZXkgYXJlIHRyYW5zZm9ybWVkIGludG9cblx0ICogd29ybGQgc3BhY2UgdG8gYmUgY29uc2lzdGVudCB3aXRoIHRocmVlJ3MgcmVzdWx0cy5cblx0ICpcblx0ICogQHBhcmFtIHtSYXl9IHJheVxuXHQgKiBAcGFyYW0ge251bWJlcnxNYXRlcmlhbHxBcnJheTxNYXRlcmlhbD59IFttYXRlcmlhbE9yU2lkZT1Gcm9udFNpZGVdXG5cdCAqIEBwYXJhbSB7bnVtYmVyfSBbbmVhcj0wXVxuXHQgKiBAcGFyYW0ge251bWJlcn0gW2Zhcj1JbmZpbml0eV1cblx0ICogQHJldHVybnMge0FycmF5PEludGVyc2VjdGlvbj59XG5cdCAqL1xuXHRyYXljYXN0KCByYXksIG1hdGVyaWFsT3JTaWRlID0gRnJvbnRTaWRlLCBuZWFyID0gMCwgZmFyID0gSW5maW5pdHkgKSB7XG5cblx0XHRjb25zdCByb290cyA9IHRoaXMuX3Jvb3RzO1xuXHRcdGNvbnN0IGludGVyc2VjdHMgPSBbXTtcblx0XHRjb25zdCByYXljYXN0RnVuYyA9IHRoaXMuaW5kaXJlY3QgPyByYXljYXN0X2luZGlyZWN0IDogcmF5Y2FzdDtcblx0XHRmb3IgKCBsZXQgaSA9IDAsIGwgPSByb290cy5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRyYXljYXN0RnVuYyggdGhpcywgaSwgbWF0ZXJpYWxPclNpZGUsIHJheSwgaW50ZXJzZWN0cywgbmVhciwgZmFyICk7XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gaW50ZXJzZWN0cztcblxuXHR9XG5cblx0LyoqXG5cdCAqIFJldHVybnMgdGhlIGZpcnN0IHJheWNhc3QgaGl0IGluIHRoZSBtb2RlbC4gVGhpcyBpcyB0eXBpY2FsbHkgbXVjaCBmYXN0ZXIgdGhhbiByZXR1cm5pbmdcblx0ICogYWxsIGhpdHMuIFNlZSBgcmF5Y2FzdGAgZm9yIGluZm9ybWF0aW9uIG9uIHRoZSBzaWRlIGFuZCBtYXRlcmlhbCBvcHRpb25zIGFzIHdlbGwgYXMgdGhlXG5cdCAqIGZyYW1lIG9mIHRoZSByZXR1cm5lZCBpbnRlcnNlY3Rpb25zLlxuXHQgKlxuXHQgKiBAcGFyYW0ge1JheX0gcmF5XG5cdCAqIEBwYXJhbSB7bnVtYmVyfE1hdGVyaWFsfEFycmF5PE1hdGVyaWFsPn0gW21hdGVyaWFsT3JTaWRlPUZyb250U2lkZV1cblx0ICogQHBhcmFtIHtudW1iZXJ9IFtuZWFyPTBdXG5cdCAqIEBwYXJhbSB7bnVtYmVyfSBbZmFyPUluZmluaXR5XVxuXHQgKiBAcmV0dXJucyB7SW50ZXJzZWN0aW9ufG51bGx9XG5cdCAqL1xuXHRyYXljYXN0Rmlyc3QoIHJheSwgbWF0ZXJpYWxPclNpZGUgPSBGcm9udFNpZGUsIG5lYXIgPSAwLCBmYXIgPSBJbmZpbml0eSApIHtcblxuXHRcdGNvbnN0IHJvb3RzID0gdGhpcy5fcm9vdHM7XG5cdFx0bGV0IGNsb3Nlc3RSZXN1bHQgPSBudWxsO1xuXG5cdFx0Y29uc3QgcmF5Y2FzdEZpcnN0RnVuYyA9IHRoaXMuaW5kaXJlY3QgPyByYXljYXN0Rmlyc3RfaW5kaXJlY3QgOiByYXljYXN0Rmlyc3Q7XG5cdFx0Zm9yICggbGV0IGkgPSAwLCBsID0gcm9vdHMubGVuZ3RoOyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0Y29uc3QgcmVzdWx0ID0gcmF5Y2FzdEZpcnN0RnVuYyggdGhpcywgaSwgbWF0ZXJpYWxPclNpZGUsIHJheSwgbmVhciwgZmFyICk7XG5cdFx0XHRpZiAoIHJlc3VsdCAhPSBudWxsICYmICggY2xvc2VzdFJlc3VsdCA9PSBudWxsIHx8IHJlc3VsdC5kaXN0YW5jZSA8IGNsb3Nlc3RSZXN1bHQuZGlzdGFuY2UgKSApIHtcblxuXHRcdFx0XHRjbG9zZXN0UmVzdWx0ID0gcmVzdWx0O1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gY2xvc2VzdFJlc3VsdDtcblxuXHR9XG5cblx0LyoqXG5cdCAqIFJldHVybnMgd2hldGhlciBvciBub3QgdGhlIG1lc2ggaW50ZXJzZWN0cyB0aGUgZ2l2ZW4gZ2VvbWV0cnkuXG5cdCAqXG5cdCAqIFRoZSBgZ2VvbWV0cnlUb0J2aGAgcGFyYW1ldGVyIGlzIHRoZSB0cmFuc2Zvcm0gb2YgdGhlIGdlb21ldHJ5IGluIHRoZSBCVkgncyBsb2NhbCBmcmFtZS5cblx0ICpcblx0ICogUGVyZm9ybWFuY2UgaW1wcm92ZXMgY29uc2lkZXJhYmx5IGlmIHRoZSBwcm92aWRlZCBnZW9tZXRyeSBhbHNvIGhhcyBhIGBib3VuZHNUcmVlYC5cblx0ICpcblx0ICogQHBhcmFtIHtCdWZmZXJHZW9tZXRyeX0gb3RoZXJHZW9tZXRyeVxuXHQgKiBAcGFyYW0ge01hdHJpeDR9IGdlb21ldHJ5VG9CdmggLSBUcmFuc2Zvcm0gb2YgYG90aGVyR2VvbWV0cnlgIGludG8gdGhlIGxvY2FsIHNwYWNlIG9mXG5cdCAqICAgdGhpcyBCVkguXG5cdCAqIEByZXR1cm5zIHtib29sZWFufVxuXHQgKi9cblx0aW50ZXJzZWN0c0dlb21ldHJ5KCBvdGhlckdlb21ldHJ5LCBnZW9tVG9NZXNoICkge1xuXG5cdFx0bGV0IHJlc3VsdCA9IGZhbHNlO1xuXHRcdGNvbnN0IHJvb3RzID0gdGhpcy5fcm9vdHM7XG5cdFx0Y29uc3QgaW50ZXJzZWN0c0dlb21ldHJ5RnVuYyA9IHRoaXMuaW5kaXJlY3QgPyBpbnRlcnNlY3RzR2VvbWV0cnlfaW5kaXJlY3QgOiBpbnRlcnNlY3RzR2VvbWV0cnk7XG5cdFx0Zm9yICggbGV0IGkgPSAwLCBsID0gcm9vdHMubGVuZ3RoOyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0cmVzdWx0ID0gaW50ZXJzZWN0c0dlb21ldHJ5RnVuYyggdGhpcywgaSwgb3RoZXJHZW9tZXRyeSwgZ2VvbVRvTWVzaCApO1xuXG5cdFx0XHRpZiAoIHJlc3VsdCApIHtcblxuXHRcdFx0XHRicmVhaztcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHJlc3VsdDtcblxuXHR9XG5cblx0LyoqXG5cdCAqIEEgZ2VuZXJhbGl6ZWQgY2FzdCBmdW5jdGlvbiB0aGF0IGNhbiBiZSB1c2VkIHRvIGltcGxlbWVudCBpbnRlcnNlY3Rpb24gbG9naWMgZm9yIGN1c3RvbVxuXHQgKiBzaGFwZXMuIFRoaXMgaXMgdXNlZCBpbnRlcm5hbGx5IGZvciBgaW50ZXJzZWN0c0JveGAsIGBpbnRlcnNlY3RzU3BoZXJlYCwgYW5kIG1vcmUuIFRoZVxuXHQgKiBmdW5jdGlvbiByZXR1cm5zIGFzIHNvb24gYXMgYSB0cmlhbmdsZSBoYXMgYmVlbiByZXBvcnRlZCBhcyBpbnRlcnNlY3RlZCBhbmQgcmV0dXJucyBgdHJ1ZWBcblx0ICogaWYgYSB0cmlhbmdsZSBoYXMgYmVlbiBpbnRlcnNlY3RlZC5cblx0ICpcblx0ICogQHBhcmFtIHtPYmplY3R9IGNhbGxiYWNrc1xuXHQgKiBAcGFyYW0ge0ludGVyc2VjdHNCb3VuZHNDYWxsYmFja30gY2FsbGJhY2tzLmludGVyc2VjdHNCb3VuZHNcblx0ICogQHBhcmFtIHtJbnRlcnNlY3RzVHJpYW5nbGVDYWxsYmFja30gW2NhbGxiYWNrcy5pbnRlcnNlY3RzVHJpYW5nbGVdXG5cdCAqIEBwYXJhbSB7SW50ZXJzZWN0c1JhbmdlQ2FsbGJhY2t9IFtjYWxsYmFja3MuaW50ZXJzZWN0c1JhbmdlXVxuXHQgKiBAcGFyYW0ge0JvdW5kc1RyYXZlcnNlT3JkZXJDYWxsYmFja30gW2NhbGxiYWNrcy5ib3VuZHNUcmF2ZXJzZU9yZGVyXVxuXHQgKiBAcmV0dXJucyB7Ym9vbGVhbn1cblx0ICovXG5cdHNoYXBlY2FzdCggY2FsbGJhY2tzICkge1xuXG5cdFx0Y29uc3QgdHJpYW5nbGUgPSBFeHRlbmRlZFRyaWFuZ2xlUG9vbC5nZXRQcmltaXRpdmUoKTtcblx0XHRjb25zdCByZXN1bHQgPSBzdXBlci5zaGFwZWNhc3QoXG5cdFx0XHR7XG5cdFx0XHRcdC4uLmNhbGxiYWNrcyxcblx0XHRcdFx0aW50ZXJzZWN0c1ByaW1pdGl2ZTogY2FsbGJhY2tzLmludGVyc2VjdHNUcmlhbmdsZSxcblx0XHRcdFx0c2NyYXRjaFByaW1pdGl2ZTogdHJpYW5nbGUsXG5cblx0XHRcdFx0Ly8gVE9ETzogaXMgdGhlIHBlcmZvcm1hbmNlIHNpZ25pZmljYW50IGVub3VnaCBmb3IgdGhlIGFkZGVkIGNvbXBsZXhpdHkgaGVyZT9cblx0XHRcdFx0Ly8gY2FuIHdlIGp1c3QgdXNlIG9uZSBmdW5jdGlvbj9cblx0XHRcdFx0aXRlcmF0ZTogdGhpcy5pbmRpcmVjdCA/IGl0ZXJhdGVPdmVyVHJpYW5nbGVzX2luZGlyZWN0IDogaXRlcmF0ZU92ZXJUcmlhbmdsZXMsXG5cdFx0XHR9XG5cdFx0KTtcblx0XHRFeHRlbmRlZFRyaWFuZ2xlUG9vbC5yZWxlYXNlUHJpbWl0aXZlKCB0cmlhbmdsZSApO1xuXG5cdFx0cmV0dXJuIHJlc3VsdDtcblxuXHR9XG5cblx0LyoqXG5cdCAqIEEgZ2VuZXJhbGl6ZWQgY2FzdCBmdW5jdGlvbiB0aGF0IHRyYXZlcnNlcyB0d28gQlZIIHN0cnVjdHVyZXMgc2ltdWx0YW5lb3VzbHkgdG8gcGVyZm9ybVxuXHQgKiBpbnRlcnNlY3Rpb24gdGVzdHMgYmV0d2VlbiB0aGVtLiBUaGlzIGlzIHVzZWQgaW50ZXJuYWxseSBieSBgaW50ZXJzZWN0c0dlb21ldHJ5YC4gVGhlXG5cdCAqIGZ1bmN0aW9uIHJldHVybnMgYHRydWVgIGFzIHNvb24gYXMgYSB0cmlhbmdsZSBwYWlyIGhhcyBiZWVuIHJlcG9ydGVkIGFzIGludGVyc2VjdGVkIGJ5XG5cdCAqIHRoZSBjYWxsYmFja3MuXG5cdCAqXG5cdCAqIGBtYXRyaXhUb0xvY2FsYCBpcyBhIE1hdHJpeDQgdGhhdCB0cmFuc2Zvcm1zIGBvdGhlckJ2aGAgaW50byB0aGUgbG9jYWwgc3BhY2Ugb2YgdGhpcyBCVkguXG5cdCAqIFRoZSBvdGhlciBCVkgncyB0cmlhbmdsZXMgYXJlIHRyYW5zZm9ybWVkIGJ5IHRoaXMgbWF0cml4IGJlZm9yZSBpbnRlcnNlY3Rpb24gdGVzdHMuXG5cdCAqXG5cdCAqIEBwYXJhbSB7TWVzaEJWSH0gb3RoZXJCdmhcblx0ICogQHBhcmFtIHtNYXRyaXg0fSBtYXRyaXhUb0xvY2FsIC0gVHJhbnNmb3JtcyBgb3RoZXJCdmhgIGludG8gdGhlIGxvY2FsIHNwYWNlIG9mIHRoaXMgQlZILlxuXHQgKiBAcGFyYW0ge09iamVjdH0gY2FsbGJhY2tzXG5cdCAqIEBwYXJhbSB7SW50ZXJzZWN0c1Jhbmdlc0NhbGxiYWNrfSBbY2FsbGJhY2tzLmludGVyc2VjdHNSYW5nZXNdXG5cdCAqIEBwYXJhbSB7SW50ZXJzZWN0c1RyaWFuZ2xlc0NhbGxiYWNrfSBbY2FsbGJhY2tzLmludGVyc2VjdHNUcmlhbmdsZXNdXG5cdCAqIEByZXR1cm5zIHtib29sZWFufVxuXHQgKi9cblx0YnZoY2FzdCggb3RoZXJCdmgsIG1hdHJpeFRvTG9jYWwsIGNhbGxiYWNrcyApIHtcblxuXHRcdGxldCB7XG5cdFx0XHRpbnRlcnNlY3RzUmFuZ2VzLFxuXHRcdFx0aW50ZXJzZWN0c1RyaWFuZ2xlcyxcblx0XHR9ID0gY2FsbGJhY2tzO1xuXG5cdFx0Y29uc3QgdHJpYW5nbGUxID0gRXh0ZW5kZWRUcmlhbmdsZVBvb2wuZ2V0UHJpbWl0aXZlKCk7XG5cdFx0Y29uc3QgaW5kZXhBdHRyMSA9IHRoaXMuZ2VvbWV0cnkuaW5kZXg7XG5cdFx0Y29uc3QgcG9zaXRpb25BdHRyMSA9IHRoaXMuZ2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblx0XHRjb25zdCBhc3NpZ25UcmlhbmdsZTEgPSB0aGlzLmluZGlyZWN0ID9cblx0XHRcdGkxID0+IHtcblxuXG5cdFx0XHRcdGNvbnN0IHRpID0gdGhpcy5yZXNvbHZlVHJpYW5nbGVJbmRleCggaTEgKTtcblx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlMSwgdGkgKiAzLCBpbmRleEF0dHIxLCBwb3NpdGlvbkF0dHIxICk7XG5cblx0XHRcdH0gOlxuXHRcdFx0aTEgPT4ge1xuXG5cdFx0XHRcdHNldFRyaWFuZ2xlKCB0cmlhbmdsZTEsIGkxICogMywgaW5kZXhBdHRyMSwgcG9zaXRpb25BdHRyMSApO1xuXG5cdFx0XHR9O1xuXG5cdFx0Y29uc3QgdHJpYW5nbGUyID0gRXh0ZW5kZWRUcmlhbmdsZVBvb2wuZ2V0UHJpbWl0aXZlKCk7XG5cdFx0Y29uc3QgaW5kZXhBdHRyMiA9IG90aGVyQnZoLmdlb21ldHJ5LmluZGV4O1xuXHRcdGNvbnN0IHBvc2l0aW9uQXR0cjIgPSBvdGhlckJ2aC5nZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXHRcdGNvbnN0IGFzc2lnblRyaWFuZ2xlMiA9IG90aGVyQnZoLmluZGlyZWN0ID9cblx0XHRcdGkyID0+IHtcblxuXHRcdFx0XHRjb25zdCB0aTIgPSBvdGhlckJ2aC5yZXNvbHZlVHJpYW5nbGVJbmRleCggaTIgKTtcblx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlMiwgdGkyICogMywgaW5kZXhBdHRyMiwgcG9zaXRpb25BdHRyMiApO1xuXG5cdFx0XHR9IDpcblx0XHRcdGkyID0+IHtcblxuXHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCBpMiAqIDMsIGluZGV4QXR0cjIsIHBvc2l0aW9uQXR0cjIgKTtcblxuXHRcdFx0fTtcblxuXHRcdC8vIGdlbmVyYXRlIHRyaWFuZ2xlIGNhbGxiYWNrIGlmIG5lZWRlZFxuXHRcdGlmICggaW50ZXJzZWN0c1RyaWFuZ2xlcyApIHtcblxuXHRcdFx0aWYgKCAhICggb3RoZXJCdmggaW5zdGFuY2VvZiBNZXNoQlZIICkgKSB7XG5cblx0XHRcdFx0dGhyb3cgbmV3IEVycm9yKCAnTWVzaEJWSDogXCJpbnRlcnNlY3RzVHJpYW5nbGVzXCIgY2FsbGJhY2sgY2FuIG9ubHkgYmUgdXNlZCB3aXRoIGFub3RoZXIgTWVzaEJWSC4nICk7XG5cblx0XHRcdH1cblxuXHRcdFx0Y29uc3QgaXRlcmF0ZU92ZXJEb3VibGVUcmlhbmdsZXMgPSAoIG9mZnNldDEsIGNvdW50MSwgb2Zmc2V0MiwgY291bnQyLCBkZXB0aDEsIG5vZGVJbmRleDEsIGRlcHRoMiwgbm9kZUluZGV4MiApID0+IHtcblxuXHRcdFx0XHRmb3IgKCBsZXQgaTIgPSBvZmZzZXQyLCBsMiA9IG9mZnNldDIgKyBjb3VudDI7IGkyIDwgbDI7IGkyICsrICkge1xuXG5cdFx0XHRcdFx0YXNzaWduVHJpYW5nbGUyKCBpMiApO1xuXG5cdFx0XHRcdFx0dHJpYW5nbGUyLmEuYXBwbHlNYXRyaXg0KCBtYXRyaXhUb0xvY2FsICk7XG5cdFx0XHRcdFx0dHJpYW5nbGUyLmIuYXBwbHlNYXRyaXg0KCBtYXRyaXhUb0xvY2FsICk7XG5cdFx0XHRcdFx0dHJpYW5nbGUyLmMuYXBwbHlNYXRyaXg0KCBtYXRyaXhUb0xvY2FsICk7XG5cdFx0XHRcdFx0dHJpYW5nbGUyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRcdGZvciAoIGxldCBpMSA9IG9mZnNldDEsIGwxID0gb2Zmc2V0MSArIGNvdW50MTsgaTEgPCBsMTsgaTEgKysgKSB7XG5cblx0XHRcdFx0XHRcdGFzc2lnblRyaWFuZ2xlMSggaTEgKTtcblxuXHRcdFx0XHRcdFx0dHJpYW5nbGUxLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRcdFx0aWYgKCBpbnRlcnNlY3RzVHJpYW5nbGVzKCB0cmlhbmdsZTEsIHRyaWFuZ2xlMiwgaTEsIGkyLCBkZXB0aDEsIG5vZGVJbmRleDEsIGRlcHRoMiwgbm9kZUluZGV4MiApICkge1xuXG5cdFx0XHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdFx0fTtcblxuXHRcdFx0aWYgKCBpbnRlcnNlY3RzUmFuZ2VzICkge1xuXG5cdFx0XHRcdGNvbnN0IG9yaWdpbmFsSW50ZXJzZWN0c1JhbmdlcyA9IGludGVyc2VjdHNSYW5nZXM7XG5cdFx0XHRcdGludGVyc2VjdHNSYW5nZXMgPSBmdW5jdGlvbiAoIG9mZnNldDEsIGNvdW50MSwgb2Zmc2V0MiwgY291bnQyLCBkZXB0aDEsIG5vZGVJbmRleDEsIGRlcHRoMiwgbm9kZUluZGV4MiApIHtcblxuXHRcdFx0XHRcdGlmICggISBvcmlnaW5hbEludGVyc2VjdHNSYW5nZXMoIG9mZnNldDEsIGNvdW50MSwgb2Zmc2V0MiwgY291bnQyLCBkZXB0aDEsIG5vZGVJbmRleDEsIGRlcHRoMiwgbm9kZUluZGV4MiApICkge1xuXG5cdFx0XHRcdFx0XHRyZXR1cm4gaXRlcmF0ZU92ZXJEb3VibGVUcmlhbmdsZXMoIG9mZnNldDEsIGNvdW50MSwgb2Zmc2V0MiwgY291bnQyLCBkZXB0aDEsIG5vZGVJbmRleDEsIGRlcHRoMiwgbm9kZUluZGV4MiApO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0fTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRpbnRlcnNlY3RzUmFuZ2VzID0gaXRlcmF0ZU92ZXJEb3VibGVUcmlhbmdsZXM7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdHJldHVybiBzdXBlci5idmhjYXN0KCBvdGhlckJ2aCwgbWF0cml4VG9Mb2NhbCwgeyBpbnRlcnNlY3RzUmFuZ2VzIH0gKTtcblxuXHR9XG5cblxuXHQvKiBEZXJpdmVkIENhc3QgRnVuY3Rpb25zICovXG5cblx0LyoqXG5cdCAqIFJldHVybnMgd2hldGhlciBvciBub3QgdGhlIG1lc2ggaW50ZXJzZWN0cyB0aGUgZ2l2ZW4gYm94LlxuXHQgKlxuXHQgKiBUaGUgYGJveFRvQnZoYCBwYXJhbWV0ZXIgaXMgdGhlIHRyYW5zZm9ybSBvZiB0aGUgYm94IGluIHRoZSBtZXNoZXMgZnJhbWUuXG5cdCAqXG5cdCAqIEBwYXJhbSB7Qm94M30gYm94XG5cdCAqIEBwYXJhbSB7TWF0cml4NH0gYm94VG9CdmggLSBUcmFuc2Zvcm0gb2YgdGhlIGJveCBpbiB0aGUgbG9jYWwgc3BhY2Ugb2YgdGhpcyBCVkguXG5cdCAqIEByZXR1cm5zIHtib29sZWFufVxuXHQgKi9cblx0aW50ZXJzZWN0c0JveCggYm94LCBib3hUb01lc2ggKSB7XG5cblx0XHRfb2JiLnNldCggYm94Lm1pbiwgYm94Lm1heCwgYm94VG9NZXNoICk7XG5cdFx0X29iYi5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRyZXR1cm4gdGhpcy5zaGFwZWNhc3QoXG5cdFx0XHR7XG5cdFx0XHRcdGludGVyc2VjdHNCb3VuZHM6IGJveCA9PiBfb2JiLmludGVyc2VjdHNCb3goIGJveCApLFxuXHRcdFx0XHRpbnRlcnNlY3RzVHJpYW5nbGU6IHRyaSA9PiBfb2JiLmludGVyc2VjdHNUcmlhbmdsZSggdHJpIClcblx0XHRcdH1cblx0XHQpO1xuXG5cdH1cblxuXHQvKipcblx0ICogUmV0dXJucyB3aGV0aGVyIG9yIG5vdCB0aGUgbWVzaCBpbnRlcnNlY3RzIHRoZSBnaXZlbiBzcGhlcmUuXG5cdCAqXG5cdCAqIEBwYXJhbSB7U3BoZXJlfSBzcGhlcmVcblx0ICogQHJldHVybnMge2Jvb2xlYW59XG5cdCAqL1xuXHRpbnRlcnNlY3RzU3BoZXJlKCBzcGhlcmUgKSB7XG5cblx0XHRyZXR1cm4gdGhpcy5zaGFwZWNhc3QoXG5cdFx0XHR7XG5cdFx0XHRcdGludGVyc2VjdHNCb3VuZHM6IGJveCA9PiBzcGhlcmUuaW50ZXJzZWN0c0JveCggYm94ICksXG5cdFx0XHRcdGludGVyc2VjdHNUcmlhbmdsZTogdHJpID0+IHRyaS5pbnRlcnNlY3RzU3BoZXJlKCBzcGhlcmUgKVxuXHRcdFx0fVxuXHRcdCk7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBDb21wdXRlcyB0aGUgY2xvc2VzdCBkaXN0YW5jZSBmcm9tIHRoZSBnZW9tZXRyeSB0byB0aGUgbWVzaCBhbmQgcHV0cyB0aGUgY2xvc2VzdCBwb2ludCBvblxuXHQgKiB0aGUgbWVzaCBpbiBgdGFyZ2V0MWAgKGluIHRoZSBmcmFtZSBvZiB0aGUgQlZIKSBhbmQgdGhlIGNsb3Nlc3QgcG9pbnQgb24gdGhlIG90aGVyXG5cdCAqIGdlb21ldHJ5IGluIGB0YXJnZXQyYCAoaW4gdGhlIGdlb21ldHJ5IGZyYW1lKS4gSWYgYHRhcmdldDFgIGlzIG5vdCBwcm92aWRlZCBhIG5ldyBPYmplY3Rcblx0ICogaXMgY3JlYXRlZCBhbmQgcmV0dXJuZWQgZnJvbSB0aGUgZnVuY3Rpb24uXG5cdCAqXG5cdCAqIFRoZSBgZ2VvbWV0cnlUb0J2aGAgcGFyYW1ldGVyIGlzIHRoZSB0cmFuc2Zvcm0gb2YgdGhlIGdlb21ldHJ5IGluIHRoZSBCVkgncyBsb2NhbCBmcmFtZS5cblx0ICpcblx0ICogSWYgYSBwb2ludCBpcyBmb3VuZCB0aGF0IGlzIGNsb3NlciB0aGFuIGBtaW5UaHJlc2hvbGRgIHRoZW4gdGhlIGZ1bmN0aW9uIHdpbGwgcmV0dXJuIHRoYXRcblx0ICogcmVzdWx0IGVhcmx5LiBBbnkgdHJpYW5nbGVzIG9yIHBvaW50cyBvdXRzaWRlIG9mIGBtYXhUaHJlc2hvbGRgIGFyZSBpZ25vcmVkLiBJZiBubyBwb2ludFxuXHQgKiBpcyBmb3VuZCB3aXRoaW4gdGhlIG1pbiAvIG1heCB0aHJlc2hvbGRzIHRoZW4gYG51bGxgIGlzIHJldHVybmVkIGFuZCB0aGUgdGFyZ2V0IG9iamVjdHNcblx0ICogYXJlIG5vdCBtb2RpZmllZC5cblx0ICpcblx0ICogVGhlIHJldHVybmVkIGZhY2VJbmRleCBpbiBgdGFyZ2V0MWAgYW5kIGB0YXJnZXQyYCBjYW4gYmUgdXNlZCB3aXRoIHRoZSBzdGFuZGFsb25lIGZ1bmN0aW9uXG5cdCAqIGBnZXRUcmlhbmdsZUhpdFBvaW50SW5mb2AgdG8gb2J0YWluIG1vcmUgaW5mb3JtYXRpb24gbGlrZSBVViBjb29yZGluYXRlcywgdHJpYW5nbGUgbm9ybWFsXG5cdCAqIGFuZCBtYXRlcmlhbEluZGV4LlxuXHQgKlxuXHQgKiBAbm90ZSBUaGlzIGZ1bmN0aW9uIGNhbiBiZSB2ZXJ5IHNsb3cgaWYgYGdlb21ldHJ5YCBkb2VzIG5vdCBoYXZlIGEgYGdlb21ldHJ5LmJvdW5kc1RyZWVgXG5cdCAqIGNvbXB1dGVkLlxuXHQgKlxuXHQgKiBAcGFyYW0ge0J1ZmZlckdlb21ldHJ5fSBvdGhlckdlb21ldHJ5XG5cdCAqIEBwYXJhbSB7TWF0cml4NH0gZ2VvbWV0cnlUb0J2aCAtIFRyYW5zZm9ybSBvZiBgb3RoZXJHZW9tZXRyeWAgaW50byB0aGUgbG9jYWwgc3BhY2Ugb2Zcblx0ICogICB0aGlzIEJWSC5cblx0ICogQHBhcmFtIHtIaXRQb2ludEluZm99IFt0YXJnZXQxPXt9XVxuXHQgKiBAcGFyYW0ge0hpdFBvaW50SW5mb30gW3RhcmdldDI9e31dXG5cdCAqIEBwYXJhbSB7bnVtYmVyfSBbbWluVGhyZXNob2xkPTBdXG5cdCAqIEBwYXJhbSB7bnVtYmVyfSBbbWF4VGhyZXNob2xkPUluZmluaXR5XVxuXHQgKiBAcmV0dXJucyB7SGl0UG9pbnRJbmZvfG51bGx9XG5cdCAqL1xuXHRjbG9zZXN0UG9pbnRUb0dlb21ldHJ5KCBvdGhlckdlb21ldHJ5LCBnZW9tZXRyeVRvQnZoLCB0YXJnZXQxID0geyB9LCB0YXJnZXQyID0geyB9LCBtaW5UaHJlc2hvbGQgPSAwLCBtYXhUaHJlc2hvbGQgPSBJbmZpbml0eSApIHtcblxuXHRcdGNvbnN0IGNsb3Nlc3RQb2ludFRvR2VvbWV0cnlGdW5jID0gdGhpcy5pbmRpcmVjdCA/IGNsb3Nlc3RQb2ludFRvR2VvbWV0cnlfaW5kaXJlY3QgOiBjbG9zZXN0UG9pbnRUb0dlb21ldHJ5O1xuXHRcdHJldHVybiBjbG9zZXN0UG9pbnRUb0dlb21ldHJ5RnVuYyhcblx0XHRcdHRoaXMsXG5cdFx0XHRvdGhlckdlb21ldHJ5LFxuXHRcdFx0Z2VvbWV0cnlUb0J2aCxcblx0XHRcdHRhcmdldDEsXG5cdFx0XHR0YXJnZXQyLFxuXHRcdFx0bWluVGhyZXNob2xkLFxuXHRcdFx0bWF4VGhyZXNob2xkLFxuXHRcdCk7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBDb21wdXRlcyB0aGUgY2xvc2VzdCBkaXN0YW5jZSBmcm9tIHRoZSBwb2ludCB0byB0aGUgbWVzaCBhbmQgZ2l2ZXMgYWRkaXRpb25hbCBpbmZvcm1hdGlvblxuXHQgKiBpbiBgdGFyZ2V0YC4gVGhlIHRhcmdldCBjYW4gYmUgbGVmdCB1bmRlZmluZWQgdG8gZGVmYXVsdCB0byBhIG5ldyBvYmplY3Qgd2hpY2ggaXNcblx0ICogdWx0aW1hdGVseSByZXR1cm5lZCBieSB0aGUgZnVuY3Rpb24uXG5cdCAqXG5cdCAqIElmIGEgcG9pbnQgaXMgZm91bmQgdGhhdCBpcyBjbG9zZXIgdGhhbiBgbWluVGhyZXNob2xkYCB0aGVuIHRoZSBmdW5jdGlvbiB3aWxsIHJldHVybiB0aGF0XG5cdCAqIHJlc3VsdCBlYXJseS4gQW55IHRyaWFuZ2xlcyBvciBwb2ludHMgb3V0c2lkZSBvZiBgbWF4VGhyZXNob2xkYCBhcmUgaWdub3JlZC4gSWYgbm8gcG9pbnRcblx0ICogaXMgZm91bmQgd2l0aGluIHRoZSBtaW4gLyBtYXggdGhyZXNob2xkcyB0aGVuIGBudWxsYCBpcyByZXR1cm5lZCBhbmQgdGhlIGB0YXJnZXRgIG9iamVjdFxuXHQgKiBpcyBub3QgbW9kaWZpZWQuXG5cdCAqXG5cdCAqIFRoZSByZXR1cm5lZCBmYWNlSW5kZXggY2FuIGJlIHVzZWQgd2l0aCB0aGUgc3RhbmRhbG9uZSBmdW5jdGlvbiBgZ2V0VHJpYW5nbGVIaXRQb2ludEluZm9gXG5cdCAqIHRvIG9idGFpbiBtb3JlIGluZm9ybWF0aW9uIGxpa2UgVVYgY29vcmRpbmF0ZXMsIHRyaWFuZ2xlIG5vcm1hbCBhbmQgbWF0ZXJpYWxJbmRleC5cblx0ICpcblx0ICogQHBhcmFtIHtWZWN0b3IzfSBwb2ludFxuXHQgKiBAcGFyYW0ge0hpdFBvaW50SW5mb30gW3RhcmdldD17fV1cblx0ICogQHBhcmFtIHtudW1iZXJ9IFttaW5UaHJlc2hvbGQ9MF1cblx0ICogQHBhcmFtIHtudW1iZXJ9IFttYXhUaHJlc2hvbGQ9SW5maW5pdHldXG5cdCAqIEByZXR1cm5zIHtIaXRQb2ludEluZm98bnVsbH1cblx0ICovXG5cdGNsb3Nlc3RQb2ludFRvUG9pbnQoIHBvaW50LCB0YXJnZXQgPSB7IH0sIG1pblRocmVzaG9sZCA9IDAsIG1heFRocmVzaG9sZCA9IEluZmluaXR5ICkge1xuXG5cdFx0cmV0dXJuIGNsb3Nlc3RQb2ludFRvUG9pbnQoXG5cdFx0XHR0aGlzLFxuXHRcdFx0cG9pbnQsXG5cdFx0XHR0YXJnZXQsXG5cdFx0XHRtaW5UaHJlc2hvbGQsXG5cdFx0XHRtYXhUaHJlc2hvbGQsXG5cdFx0KTtcblxuXHR9XG5cbn1cbiIsICIvKiogQGltcG9ydCB7IEJveDMsIFRyaWFuZ2xlIH0gZnJvbSAndGhyZWUnICovXG5pbXBvcnQgeyBWZWN0b3IzLCBNYXRyaXg0LCBMaW5lMyB9IGZyb20gJ3RocmVlJztcbmltcG9ydCB7IFNlcGFyYXRpbmdBeGlzQm91bmRzIH0gZnJvbSAnLi9TZXBhcmF0aW5nQXhpc0JvdW5kcy5qcyc7XG5pbXBvcnQgeyBFeHRlbmRlZFRyaWFuZ2xlIH0gZnJvbSAnLi9FeHRlbmRlZFRyaWFuZ2xlLmpzJztcbmltcG9ydCB7IGNsb3Nlc3RQb2ludHNTZWdtZW50VG9TZWdtZW50IH0gZnJvbSAnLi9NYXRoVXRpbGl0aWVzLmpzJztcblxuLyoqXG4gKiBBbiBvcmllbnRlZCB2ZXJzaW9uIG9mIHRocmVlLmpzJyBCb3gzIGNsYXNzLiBBIHZhcmlldHkgb2YgZGVyaXZhdGl2ZSB2YWx1ZXMgYXJlIGNhY2hlZCBvbiB0aGVcbiAqIG9iamVjdCB0byBhY2NlbGVyYXRlIHRoZSBpbnRlcnNlY3Rpb24gZnVuY3Rpb25zLiBgLm5lZWRzVXBkYXRlYCBtdXN0IGJlIHNldCB0byB0cnVlIHdoZW5cbiAqIG1vZGlmeWluZyB0aGUgYm94IHBhcmFtZXRlcnMuXG4gKlxuICogQHBhcmFtIHtWZWN0b3IzfSBbbWluXVxuICogQHBhcmFtIHtWZWN0b3IzfSBbbWF4XVxuICogQHBhcmFtIHtNYXRyaXg0fSBbbWF0cml4XVxuICovXG5leHBvcnQgY2xhc3MgT3JpZW50ZWRCb3gge1xuXG5cdGNvbnN0cnVjdG9yKCBtaW4sIG1heCwgbWF0cml4ICkge1xuXG5cdFx0dGhpcy5pc09yaWVudGVkQm94ID0gdHJ1ZTtcblxuXHRcdC8qKiBAdHlwZSB7VmVjdG9yM30gKi9cblx0XHR0aGlzLm1pbiA9IG5ldyBWZWN0b3IzKCk7XG5cblx0XHQvKiogQHR5cGUge1ZlY3RvcjN9ICovXG5cdFx0dGhpcy5tYXggPSBuZXcgVmVjdG9yMygpO1xuXG5cdFx0LyoqXG5cdFx0ICogTWF0cml4IHRyYW5zZm9ybWF0aW9uIGFwcGxpZWQgdG8gdGhlIGJveC5cblx0XHQgKiBAdHlwZSB7TWF0cml4NH1cblx0XHQgKi9cblx0XHR0aGlzLm1hdHJpeCA9IG5ldyBNYXRyaXg0KCk7XG5cdFx0dGhpcy5pbnZNYXRyaXggPSBuZXcgTWF0cml4NCgpO1xuXHRcdHRoaXMucG9pbnRzID0gbmV3IEFycmF5KCA4ICkuZmlsbCgpLm1hcCggKCkgPT4gbmV3IFZlY3RvcjMoKSApO1xuXHRcdHRoaXMuc2F0QXhlcyA9IG5ldyBBcnJheSggMyApLmZpbGwoKS5tYXAoICgpID0+IG5ldyBWZWN0b3IzKCkgKTtcblx0XHR0aGlzLnNhdEJvdW5kcyA9IG5ldyBBcnJheSggMyApLmZpbGwoKS5tYXAoICgpID0+IG5ldyBTZXBhcmF0aW5nQXhpc0JvdW5kcygpICk7XG5cdFx0dGhpcy5hbGlnbmVkU2F0Qm91bmRzID0gbmV3IEFycmF5KCAzICkuZmlsbCgpLm1hcCggKCkgPT4gbmV3IFNlcGFyYXRpbmdBeGlzQm91bmRzKCkgKTtcblx0XHQvKipcblx0XHQgKiBJbmRpY2F0ZXMgdGhhdCB0aGUgYm91bmRpbmcgYm94IGZpZWxkcyBoYXZlIGNoYW5nZWQgc28gY2FjaGVkIHZhcmlhYmxlcyB0byBhY2NlbGVyYXRlXG5cdFx0ICogb3RoZXIgZnVuY3Rpb24gZXhlY3V0aW9uIGNhbiBiZSB1cGRhdGVkLiBNdXN0IGJlIHNldCB0byB0cnVlIGFmdGVyIG1vZGlmeWluZyB0aGVcblx0XHQgKiBvcmllbnRlZCBib3ggYG1pbmAsIGBtYXhgLCBgbWF0cml4YCBmaWVsZHMuXG5cdFx0ICogQHR5cGUge2Jvb2xlYW59XG5cdFx0ICovXG5cdFx0dGhpcy5uZWVkc1VwZGF0ZSA9IGZhbHNlO1xuXG5cdFx0aWYgKCBtaW4gKSB0aGlzLm1pbi5jb3B5KCBtaW4gKTtcblx0XHRpZiAoIG1heCApIHRoaXMubWF4LmNvcHkoIG1heCApO1xuXHRcdGlmICggbWF0cml4ICkgdGhpcy5tYXRyaXguY29weSggbWF0cml4ICk7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBTZXRzIHRoZSBvcmllbnRlZCBib3ggcGFyYW1ldGVycy5cblx0ICogQHBhcmFtIHtWZWN0b3IzfSBtaW5cblx0ICogQHBhcmFtIHtWZWN0b3IzfSBtYXhcblx0ICogQHBhcmFtIHtNYXRyaXg0fSBtYXRyaXhcblx0ICovXG5cdHNldCggbWluLCBtYXgsIG1hdHJpeCApIHtcblxuXHRcdHRoaXMubWluLmNvcHkoIG1pbiApO1xuXHRcdHRoaXMubWF4LmNvcHkoIG1heCApO1xuXHRcdHRoaXMubWF0cml4LmNvcHkoIG1hdHJpeCApO1xuXHRcdHRoaXMubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdH1cblxuXHRjb3B5KCBvdGhlciApIHtcblxuXHRcdHRoaXMubWluLmNvcHkoIG90aGVyLm1pbiApO1xuXHRcdHRoaXMubWF4LmNvcHkoIG90aGVyLm1heCApO1xuXHRcdHRoaXMubWF0cml4LmNvcHkoIG90aGVyLm1hdHJpeCApO1xuXHRcdHRoaXMubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdH1cblxufVxuXG5PcmllbnRlZEJveC5wcm90b3R5cGUudXBkYXRlID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0cmV0dXJuIGZ1bmN0aW9uIHVwZGF0ZSgpIHtcblxuXHRcdGNvbnN0IG1hdHJpeCA9IHRoaXMubWF0cml4O1xuXHRcdGNvbnN0IG1pbiA9IHRoaXMubWluO1xuXHRcdGNvbnN0IG1heCA9IHRoaXMubWF4O1xuXG5cdFx0Y29uc3QgcG9pbnRzID0gdGhpcy5wb2ludHM7XG5cdFx0Zm9yICggbGV0IHggPSAwOyB4IDw9IDE7IHggKysgKSB7XG5cblx0XHRcdGZvciAoIGxldCB5ID0gMDsgeSA8PSAxOyB5ICsrICkge1xuXG5cdFx0XHRcdGZvciAoIGxldCB6ID0gMDsgeiA8PSAxOyB6ICsrICkge1xuXG5cdFx0XHRcdFx0Y29uc3QgaSA9ICggKCAxIDw8IDAgKSAqIHggKSB8ICggKCAxIDw8IDEgKSAqIHkgKSB8ICggKCAxIDw8IDIgKSAqIHogKTtcblx0XHRcdFx0XHRjb25zdCB2ID0gcG9pbnRzWyBpIF07XG5cdFx0XHRcdFx0di54ID0geCA/IG1heC54IDogbWluLng7XG5cdFx0XHRcdFx0di55ID0geSA/IG1heC55IDogbWluLnk7XG5cdFx0XHRcdFx0di56ID0geiA/IG1heC56IDogbWluLno7XG5cblx0XHRcdFx0XHR2LmFwcGx5TWF0cml4NCggbWF0cml4ICk7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRjb25zdCBzYXRCb3VuZHMgPSB0aGlzLnNhdEJvdW5kcztcblx0XHRjb25zdCBzYXRBeGVzID0gdGhpcy5zYXRBeGVzO1xuXHRcdGNvbnN0IG1pblZlYyA9IHBvaW50c1sgMCBdO1xuXHRcdGZvciAoIGxldCBpID0gMDsgaSA8IDM7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IGF4aXMgPSBzYXRBeGVzWyBpIF07XG5cdFx0XHRjb25zdCBzYiA9IHNhdEJvdW5kc1sgaSBdO1xuXHRcdFx0Y29uc3QgaW5kZXggPSAxIDw8IGk7XG5cdFx0XHRjb25zdCBwaSA9IHBvaW50c1sgaW5kZXggXTtcblxuXHRcdFx0YXhpcy5zdWJWZWN0b3JzKCBtaW5WZWMsIHBpICk7XG5cdFx0XHRzYi5zZXRGcm9tUG9pbnRzKCBheGlzLCBwb2ludHMgKTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IGFsaWduZWRTYXRCb3VuZHMgPSB0aGlzLmFsaWduZWRTYXRCb3VuZHM7XG5cdFx0YWxpZ25lZFNhdEJvdW5kc1sgMCBdLnNldEZyb21Qb2ludHNGaWVsZCggcG9pbnRzLCAneCcgKTtcblx0XHRhbGlnbmVkU2F0Qm91bmRzWyAxIF0uc2V0RnJvbVBvaW50c0ZpZWxkKCBwb2ludHMsICd5JyApO1xuXHRcdGFsaWduZWRTYXRCb3VuZHNbIDIgXS5zZXRGcm9tUG9pbnRzRmllbGQoIHBvaW50cywgJ3onICk7XG5cblx0XHR0aGlzLmludk1hdHJpeC5jb3B5KCB0aGlzLm1hdHJpeCApLmludmVydCgpO1xuXHRcdHRoaXMubmVlZHNVcGRhdGUgPSBmYWxzZTtcblxuXHR9O1xuXG59ICkoKTtcblxuLyoqXG4gKiBSZXR1cm5zIHRydWUgaWYgaW50ZXJzZWN0aW5nIHdpdGggdGhlIHByb3ZpZGVkIGJveC5cbiAqIEBmdW5jdGlvblxuICogQHBhcmFtIHtCb3gzfSBib3hcbiAqIEByZXR1cm5zIHtib29sZWFufVxuICovXG5PcmllbnRlZEJveC5wcm90b3R5cGUuaW50ZXJzZWN0c0JveCA9ICggZnVuY3Rpb24gKCkge1xuXG5cdGNvbnN0IGFhYmJCb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFNlcGFyYXRpbmdBeGlzQm91bmRzKCk7XG5cdHJldHVybiBmdW5jdGlvbiBpbnRlcnNlY3RzQm94KCBib3ggKSB7XG5cblx0XHQvLyBUT0RPOiBzaG91bGQgdGhpcyBiZSBkb2luZyBTQVQgYWdhaW5zdCB0aGUgQUFCQj9cblx0XHRpZiAoIHRoaXMubmVlZHNVcGRhdGUgKSB7XG5cblx0XHRcdHRoaXMudXBkYXRlKCk7XG5cblx0XHR9XG5cblx0XHRjb25zdCBtaW4gPSBib3gubWluO1xuXHRcdGNvbnN0IG1heCA9IGJveC5tYXg7XG5cdFx0Y29uc3Qgc2F0Qm91bmRzID0gdGhpcy5zYXRCb3VuZHM7XG5cdFx0Y29uc3Qgc2F0QXhlcyA9IHRoaXMuc2F0QXhlcztcblx0XHRjb25zdCBhbGlnbmVkU2F0Qm91bmRzID0gdGhpcy5hbGlnbmVkU2F0Qm91bmRzO1xuXG5cdFx0YWFiYkJvdW5kcy5taW4gPSBtaW4ueDtcblx0XHRhYWJiQm91bmRzLm1heCA9IG1heC54O1xuXHRcdGlmICggYWxpZ25lZFNhdEJvdW5kc1sgMCBdLmlzU2VwYXJhdGVkKCBhYWJiQm91bmRzICkgKSByZXR1cm4gZmFsc2U7XG5cblx0XHRhYWJiQm91bmRzLm1pbiA9IG1pbi55O1xuXHRcdGFhYmJCb3VuZHMubWF4ID0gbWF4Lnk7XG5cdFx0aWYgKCBhbGlnbmVkU2F0Qm91bmRzWyAxIF0uaXNTZXBhcmF0ZWQoIGFhYmJCb3VuZHMgKSApIHJldHVybiBmYWxzZTtcblxuXHRcdGFhYmJCb3VuZHMubWluID0gbWluLno7XG5cdFx0YWFiYkJvdW5kcy5tYXggPSBtYXguejtcblx0XHRpZiAoIGFsaWduZWRTYXRCb3VuZHNbIDIgXS5pc1NlcGFyYXRlZCggYWFiYkJvdW5kcyApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0Y29uc3QgYXhpcyA9IHNhdEF4ZXNbIGkgXTtcblx0XHRcdGNvbnN0IHNiID0gc2F0Qm91bmRzWyBpIF07XG5cdFx0XHRhYWJiQm91bmRzLnNldEZyb21Cb3goIGF4aXMsIGJveCApO1xuXHRcdFx0aWYgKCBzYi5pc1NlcGFyYXRlZCggYWFiYkJvdW5kcyApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHRydWU7XG5cblx0fTtcblxufSApKCk7XG5cbi8qKlxuICogUmV0dXJucyB0cnVlIGlmIGludGVyc2VjdGluZyB3aXRoIHRoZSBwcm92aWRlZCB0cmlhbmdsZS5cbiAqIEBmdW5jdGlvblxuICogQHBhcmFtIHtUcmlhbmdsZX0gdHJpYW5nbGVcbiAqIEByZXR1cm5zIHtib29sZWFufVxuICovXG5PcmllbnRlZEJveC5wcm90b3R5cGUuaW50ZXJzZWN0c1RyaWFuZ2xlID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Y29uc3Qgc2FUcmkgPSAvKiBAX19QVVJFX18gKi8gbmV3IEV4dGVuZGVkVHJpYW5nbGUoKTtcblx0Y29uc3QgcG9pbnRzQXJyID0gLyogQF9fUFVSRV9fICovIG5ldyBBcnJheSggMyApO1xuXHRjb25zdCBjYWNoZWRTYXRCb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFNlcGFyYXRpbmdBeGlzQm91bmRzKCk7XG5cdGNvbnN0IGNhY2hlZFNhdEJvdW5kczIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFNlcGFyYXRpbmdBeGlzQm91bmRzKCk7XG5cdGNvbnN0IGNhY2hlZEF4aXMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0cmV0dXJuIGZ1bmN0aW9uIGludGVyc2VjdHNUcmlhbmdsZSggdHJpYW5nbGUgKSB7XG5cblx0XHRpZiAoIHRoaXMubmVlZHNVcGRhdGUgKSB7XG5cblx0XHRcdHRoaXMudXBkYXRlKCk7XG5cblx0XHR9XG5cblx0XHRpZiAoICEgdHJpYW5nbGUuaXNFeHRlbmRlZFRyaWFuZ2xlICkge1xuXG5cdFx0XHRzYVRyaS5jb3B5KCB0cmlhbmdsZSApO1xuXHRcdFx0c2FUcmkudXBkYXRlKCk7XG5cdFx0XHR0cmlhbmdsZSA9IHNhVHJpO1xuXG5cdFx0fSBlbHNlIGlmICggdHJpYW5nbGUubmVlZHNVcGRhdGUgKSB7XG5cblx0XHRcdHRyaWFuZ2xlLnVwZGF0ZSgpO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3Qgc2F0Qm91bmRzID0gdGhpcy5zYXRCb3VuZHM7XG5cdFx0Y29uc3Qgc2F0QXhlcyA9IHRoaXMuc2F0QXhlcztcblxuXHRcdHBvaW50c0FyclsgMCBdID0gdHJpYW5nbGUuYTtcblx0XHRwb2ludHNBcnJbIDEgXSA9IHRyaWFuZ2xlLmI7XG5cdFx0cG9pbnRzQXJyWyAyIF0gPSB0cmlhbmdsZS5jO1xuXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0Y29uc3Qgc2IgPSBzYXRCb3VuZHNbIGkgXTtcblx0XHRcdGNvbnN0IHNhID0gc2F0QXhlc1sgaSBdO1xuXHRcdFx0Y2FjaGVkU2F0Qm91bmRzLnNldEZyb21Qb2ludHMoIHNhLCBwb2ludHNBcnIgKTtcblx0XHRcdGlmICggc2IuaXNTZXBhcmF0ZWQoIGNhY2hlZFNhdEJvdW5kcyApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgdHJpU2F0Qm91bmRzID0gdHJpYW5nbGUuc2F0Qm91bmRzO1xuXHRcdGNvbnN0IHRyaVNhdEF4ZXMgPSB0cmlhbmdsZS5zYXRBeGVzO1xuXHRcdGNvbnN0IHBvaW50cyA9IHRoaXMucG9pbnRzO1xuXHRcdGZvciAoIGxldCBpID0gMDsgaSA8IDM7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IHNiID0gdHJpU2F0Qm91bmRzWyBpIF07XG5cdFx0XHRjb25zdCBzYSA9IHRyaVNhdEF4ZXNbIGkgXTtcblx0XHRcdGNhY2hlZFNhdEJvdW5kcy5zZXRGcm9tUG9pbnRzKCBzYSwgcG9pbnRzICk7XG5cdFx0XHRpZiAoIHNiLmlzU2VwYXJhdGVkKCBjYWNoZWRTYXRCb3VuZHMgKSApIHJldHVybiBmYWxzZTtcblxuXHRcdH1cblxuXHRcdC8vIGNoZWNrIGNyb3NzZWQgYXhlc1xuXHRcdGZvciAoIGxldCBpID0gMDsgaSA8IDM7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IHNhMSA9IHNhdEF4ZXNbIGkgXTtcblx0XHRcdGZvciAoIGxldCBpMiA9IDA7IGkyIDwgNDsgaTIgKysgKSB7XG5cblx0XHRcdFx0Y29uc3Qgc2EyID0gdHJpU2F0QXhlc1sgaTIgXTtcblx0XHRcdFx0Y2FjaGVkQXhpcy5jcm9zc1ZlY3RvcnMoIHNhMSwgc2EyICk7XG5cdFx0XHRcdGNhY2hlZFNhdEJvdW5kcy5zZXRGcm9tUG9pbnRzKCBjYWNoZWRBeGlzLCBwb2ludHNBcnIgKTtcblx0XHRcdFx0Y2FjaGVkU2F0Qm91bmRzMi5zZXRGcm9tUG9pbnRzKCBjYWNoZWRBeGlzLCBwb2ludHMgKTtcblx0XHRcdFx0aWYgKCBjYWNoZWRTYXRCb3VuZHMuaXNTZXBhcmF0ZWQoIGNhY2hlZFNhdEJvdW5kczIgKSApIHJldHVybiBmYWxzZTtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHRydWU7XG5cblx0fTtcblxufSApKCk7XG5cbi8qKlxuICogUmV0dXJucyB0aGUgZGlzdGFuY2UgdG8gdGhlIHByb3ZpZGVkIHBvaW50LiBTZXRzIGB0YXJnZXRgIHRvIHRoZSBjbG9zZXN0IHBvaW50IG9uIHRoZSBzdXJmYWNlXG4gKiBvZiB0aGUgYm94IGlmIHByb3ZpZGVkLlxuICogQGZ1bmN0aW9uXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IHBvaW50XG4gKiBAcGFyYW0ge1ZlY3RvcjN9IHRhcmdldFxuICogQHJldHVybnMge251bWJlcn1cbiAqL1xuT3JpZW50ZWRCb3gucHJvdG90eXBlLmNsb3Nlc3RQb2ludFRvUG9pbnQgPSAoIGZ1bmN0aW9uICgpIHtcblxuXHRyZXR1cm4gZnVuY3Rpb24gY2xvc2VzdFBvaW50VG9Qb2ludCggcG9pbnQsIHRhcmdldDEgKSB7XG5cblx0XHRpZiAoIHRoaXMubmVlZHNVcGRhdGUgKSB7XG5cblx0XHRcdHRoaXMudXBkYXRlKCk7XG5cblx0XHR9XG5cblx0XHR0YXJnZXQxXG5cdFx0XHQuY29weSggcG9pbnQgKVxuXHRcdFx0LmFwcGx5TWF0cml4NCggdGhpcy5pbnZNYXRyaXggKVxuXHRcdFx0LmNsYW1wKCB0aGlzLm1pbiwgdGhpcy5tYXggKVxuXHRcdFx0LmFwcGx5TWF0cml4NCggdGhpcy5tYXRyaXggKTtcblxuXHRcdHJldHVybiB0YXJnZXQxO1xuXG5cdH07XG5cbn0gKSgpO1xuXG4vKipcbiAqIFJldHVybnMgdGhlIGRpc3RhbmNlIHRvIHRoZSBwcm92aWRlZCBwb2ludC5cbiAqIEBmdW5jdGlvblxuICogQHBhcmFtIHtWZWN0b3IzfSBwb2ludFxuICogQHJldHVybnMge251bWJlcn1cbiAqL1xuT3JpZW50ZWRCb3gucHJvdG90eXBlLmRpc3RhbmNlVG9Qb2ludCA9ICggZnVuY3Rpb24gKCkge1xuXG5cdGNvbnN0IHRhcmdldCA9IG5ldyBWZWN0b3IzKCk7XG5cdHJldHVybiBmdW5jdGlvbiBkaXN0YW5jZVRvUG9pbnQoIHBvaW50ICkge1xuXG5cdFx0dGhpcy5jbG9zZXN0UG9pbnRUb1BvaW50KCBwb2ludCwgdGFyZ2V0ICk7XG5cdFx0cmV0dXJuIHBvaW50LmRpc3RhbmNlVG8oIHRhcmdldCApO1xuXG5cdH07XG5cbn0gKSgpO1xuXG4vKipcbiAqIFJldHVybnMgdGhlIGRpc3RhbmNlIHRvIHRoZSBwcm92aWRlZCBib3guIGB0aHJlc2hvbGRgIGlzIGFuIG9wdGlvbmFsIGRpc3RhbmNlIHRvIHJldHVybiBlYXJseVxuICogaWYgdGhlIGRpc3RhbmNlIGlzIGZvdW5kIHRvIGJlIHdpdGhpbiBpdC4gYHRhcmdldDFgIGFuZCBgdGFyZ2V0MmAgYXJlIHNldCB0byB0aGUgcG9pbnRzIG9uIHRoZVxuICogc3VyZmFjZSBvZiB0aGlzIGJveCBhbmQgdGhlIGBib3hgIGFyZ3VtZW50IHJlc3BlY3RpdmVseS5cbiAqIEBmdW5jdGlvblxuICogQHBhcmFtIHtCb3gzfSBib3hcbiAqIEBwYXJhbSB7bnVtYmVyfSBbdGhyZXNob2xkPTBdXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IFt0YXJnZXQxXVxuICogQHBhcmFtIHtWZWN0b3IzfSBbdGFyZ2V0Ml1cbiAqIEByZXR1cm5zIHtudW1iZXJ9XG4gKi9cbk9yaWVudGVkQm94LnByb3RvdHlwZS5kaXN0YW5jZVRvQm94ID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Y29uc3QgeHl6RmllbGRzID0gWyAneCcsICd5JywgJ3onIF07XG5cdGNvbnN0IHNlZ21lbnRzMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgQXJyYXkoIDEyICkuZmlsbCgpLm1hcCggKCkgPT4gbmV3IExpbmUzKCkgKTtcblx0Y29uc3Qgc2VnbWVudHMyID0gLyogQF9fUFVSRV9fICovIG5ldyBBcnJheSggMTIgKS5maWxsKCkubWFwKCAoKSA9PiBuZXcgTGluZTMoKSApO1xuXG5cdGNvbnN0IHBvaW50MSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBwb2ludDIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblxuXHQvLyBlYXJseSBvdXQgaWYgd2UgZmluZCBhIHZhbHVlIGJlbG93IHRocmVzaG9sZFxuXHRyZXR1cm4gZnVuY3Rpb24gZGlzdGFuY2VUb0JveCggYm94LCB0aHJlc2hvbGQgPSAwLCB0YXJnZXQxID0gbnVsbCwgdGFyZ2V0MiA9IG51bGwgKSB7XG5cblx0XHRpZiAoIHRoaXMubmVlZHNVcGRhdGUgKSB7XG5cblx0XHRcdHRoaXMudXBkYXRlKCk7XG5cblx0XHR9XG5cblx0XHRpZiAoIHRoaXMuaW50ZXJzZWN0c0JveCggYm94ICkgKSB7XG5cblx0XHRcdGlmICggdGFyZ2V0MSB8fCB0YXJnZXQyICkge1xuXG5cdFx0XHRcdGJveC5nZXRDZW50ZXIoIHBvaW50MiApO1xuXHRcdFx0XHR0aGlzLmNsb3Nlc3RQb2ludFRvUG9pbnQoIHBvaW50MiwgcG9pbnQxICk7XG5cdFx0XHRcdGJveC5jbG9zZXN0UG9pbnRUb1BvaW50KCBwb2ludDEsIHBvaW50MiApO1xuXG5cdFx0XHRcdGlmICggdGFyZ2V0MSApIHRhcmdldDEuY29weSggcG9pbnQxICk7XG5cdFx0XHRcdGlmICggdGFyZ2V0MiApIHRhcmdldDIuY29weSggcG9pbnQyICk7XG5cblx0XHRcdH1cblxuXHRcdFx0cmV0dXJuIDA7XG5cblx0XHR9XG5cblx0XHRjb25zdCB0aHJlc2hvbGQyID0gdGhyZXNob2xkICogdGhyZXNob2xkO1xuXHRcdGNvbnN0IG1pbiA9IGJveC5taW47XG5cdFx0Y29uc3QgbWF4ID0gYm94Lm1heDtcblx0XHRjb25zdCBwb2ludHMgPSB0aGlzLnBvaW50cztcblxuXG5cdFx0Ly8gaXRlcmF0ZSBvdmVyIGV2ZXJ5IGVkZ2UgYW5kIGNvbXBhcmUgZGlzdGFuY2VzXG5cdFx0bGV0IGNsb3Nlc3REaXN0YW5jZVNxID0gSW5maW5pdHk7XG5cblx0XHQvLyBjaGVjayBvdmVyIGFsbCB0aGVzZSBwb2ludHNcblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCA4OyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBwID0gcG9pbnRzWyBpIF07XG5cdFx0XHRwb2ludDIuY29weSggcCApLmNsYW1wKCBtaW4sIG1heCApO1xuXG5cdFx0XHRjb25zdCBkaXN0ID0gcC5kaXN0YW5jZVRvU3F1YXJlZCggcG9pbnQyICk7XG5cdFx0XHRpZiAoIGRpc3QgPCBjbG9zZXN0RGlzdGFuY2VTcSApIHtcblxuXHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VTcSA9IGRpc3Q7XG5cdFx0XHRcdGlmICggdGFyZ2V0MSApIHRhcmdldDEuY29weSggcCApO1xuXHRcdFx0XHRpZiAoIHRhcmdldDIgKSB0YXJnZXQyLmNvcHkoIHBvaW50MiApO1xuXG5cdFx0XHRcdGlmICggZGlzdCA8IHRocmVzaG9sZDIgKSByZXR1cm4gTWF0aC5zcXJ0KCBkaXN0ICk7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdC8vIGdlbmVyYXRlIGFuZCBjaGVjayBhbGwgbGluZSBzZWdtZW50IGRpc3RhbmNlc1xuXHRcdGxldCBjb3VudCA9IDA7XG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0Zm9yICggbGV0IGkxID0gMDsgaTEgPD0gMTsgaTEgKysgKSB7XG5cblx0XHRcdFx0Zm9yICggbGV0IGkyID0gMDsgaTIgPD0gMTsgaTIgKysgKSB7XG5cblx0XHRcdFx0XHRjb25zdCBuZXh0SW5kZXggPSAoIGkgKyAxICkgJSAzO1xuXHRcdFx0XHRcdGNvbnN0IG5leHRJbmRleDIgPSAoIGkgKyAyICkgJSAzO1xuXG5cdFx0XHRcdFx0Ly8gZ2V0IG9iYiBsaW5lIHNlZ21lbnRzXG5cdFx0XHRcdFx0Y29uc3QgaW5kZXggPSBpMSA8PCBuZXh0SW5kZXggfCBpMiA8PCBuZXh0SW5kZXgyO1xuXHRcdFx0XHRcdGNvbnN0IGluZGV4MiA9IDEgPDwgaSB8IGkxIDw8IG5leHRJbmRleCB8IGkyIDw8IG5leHRJbmRleDI7XG5cdFx0XHRcdFx0Y29uc3QgcDEgPSBwb2ludHNbIGluZGV4IF07XG5cdFx0XHRcdFx0Y29uc3QgcDIgPSBwb2ludHNbIGluZGV4MiBdO1xuXHRcdFx0XHRcdGNvbnN0IGxpbmUxID0gc2VnbWVudHMxWyBjb3VudCBdO1xuXHRcdFx0XHRcdGxpbmUxLnNldCggcDEsIHAyICk7XG5cblxuXHRcdFx0XHRcdC8vIGdldCBhYWJiIGxpbmUgc2VnbWVudHNcblx0XHRcdFx0XHRjb25zdCBmMSA9IHh5ekZpZWxkc1sgaSBdO1xuXHRcdFx0XHRcdGNvbnN0IGYyID0geHl6RmllbGRzWyBuZXh0SW5kZXggXTtcblx0XHRcdFx0XHRjb25zdCBmMyA9IHh5ekZpZWxkc1sgbmV4dEluZGV4MiBdO1xuXHRcdFx0XHRcdGNvbnN0IGxpbmUyID0gc2VnbWVudHMyWyBjb3VudCBdO1xuXHRcdFx0XHRcdGNvbnN0IHN0YXJ0ID0gbGluZTIuc3RhcnQ7XG5cdFx0XHRcdFx0Y29uc3QgZW5kID0gbGluZTIuZW5kO1xuXG5cdFx0XHRcdFx0c3RhcnRbIGYxIF0gPSBtaW5bIGYxIF07XG5cdFx0XHRcdFx0c3RhcnRbIGYyIF0gPSBpMSA/IG1pblsgZjIgXSA6IG1heFsgZjIgXTtcblx0XHRcdFx0XHRzdGFydFsgZjMgXSA9IGkyID8gbWluWyBmMyBdIDogbWF4WyBmMyBdO1xuXG5cdFx0XHRcdFx0ZW5kWyBmMSBdID0gbWF4WyBmMSBdO1xuXHRcdFx0XHRcdGVuZFsgZjIgXSA9IGkxID8gbWluWyBmMiBdIDogbWF4WyBmMiBdO1xuXHRcdFx0XHRcdGVuZFsgZjMgXSA9IGkyID8gbWluWyBmMyBdIDogbWF4WyBmMyBdO1xuXG5cdFx0XHRcdFx0Y291bnQgKys7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHQvLyBjaGVjayBhbGwgdGhlIG90aGVyIGJveGVzIHBvaW50XG5cdFx0Zm9yICggbGV0IHggPSAwOyB4IDw9IDE7IHggKysgKSB7XG5cblx0XHRcdGZvciAoIGxldCB5ID0gMDsgeSA8PSAxOyB5ICsrICkge1xuXG5cdFx0XHRcdGZvciAoIGxldCB6ID0gMDsgeiA8PSAxOyB6ICsrICkge1xuXG5cdFx0XHRcdFx0cG9pbnQyLnggPSB4ID8gbWF4LnggOiBtaW4ueDtcblx0XHRcdFx0XHRwb2ludDIueSA9IHkgPyBtYXgueSA6IG1pbi55O1xuXHRcdFx0XHRcdHBvaW50Mi56ID0geiA/IG1heC56IDogbWluLno7XG5cblx0XHRcdFx0XHR0aGlzLmNsb3Nlc3RQb2ludFRvUG9pbnQoIHBvaW50MiwgcG9pbnQxICk7XG5cdFx0XHRcdFx0Y29uc3QgZGlzdCA9IHBvaW50Mi5kaXN0YW5jZVRvU3F1YXJlZCggcG9pbnQxICk7XG5cdFx0XHRcdFx0aWYgKCBkaXN0IDwgY2xvc2VzdERpc3RhbmNlU3EgKSB7XG5cblx0XHRcdFx0XHRcdGNsb3Nlc3REaXN0YW5jZVNxID0gZGlzdDtcblx0XHRcdFx0XHRcdGlmICggdGFyZ2V0MSApIHRhcmdldDEuY29weSggcG9pbnQxICk7XG5cdFx0XHRcdFx0XHRpZiAoIHRhcmdldDIgKSB0YXJnZXQyLmNvcHkoIHBvaW50MiApO1xuXG5cdFx0XHRcdFx0XHRpZiAoIGRpc3QgPCB0aHJlc2hvbGQyICkgcmV0dXJuIE1hdGguc3FydCggZGlzdCApO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMTI7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IGwxID0gc2VnbWVudHMxWyBpIF07XG5cdFx0XHRmb3IgKCBsZXQgaTIgPSAwOyBpMiA8IDEyOyBpMiArKyApIHtcblxuXHRcdFx0XHRjb25zdCBsMiA9IHNlZ21lbnRzMlsgaTIgXTtcblx0XHRcdFx0Y2xvc2VzdFBvaW50c1NlZ21lbnRUb1NlZ21lbnQoIGwxLCBsMiwgcG9pbnQxLCBwb2ludDIgKTtcblx0XHRcdFx0Y29uc3QgZGlzdCA9IHBvaW50MS5kaXN0YW5jZVRvU3F1YXJlZCggcG9pbnQyICk7XG5cdFx0XHRcdGlmICggZGlzdCA8IGNsb3Nlc3REaXN0YW5jZVNxICkge1xuXG5cdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlU3EgPSBkaXN0O1xuXHRcdFx0XHRcdGlmICggdGFyZ2V0MSApIHRhcmdldDEuY29weSggcG9pbnQxICk7XG5cdFx0XHRcdFx0aWYgKCB0YXJnZXQyICkgdGFyZ2V0Mi5jb3B5KCBwb2ludDIgKTtcblxuXHRcdFx0XHRcdGlmICggZGlzdCA8IHRocmVzaG9sZDIgKSByZXR1cm4gTWF0aC5zcXJ0KCBkaXN0ICk7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gTWF0aC5zcXJ0KCBjbG9zZXN0RGlzdGFuY2VTcSApO1xuXG5cdH07XG5cbn0gKSgpO1xuIiwgImltcG9ydCB7IFZlY3RvcjMgfSBmcm9tICd0aHJlZSc7XG5cbmV4cG9ydCBjbGFzcyBTZXBhcmF0aW5nQXhpc0JvdW5kcyB7XG5cblx0Y29uc3RydWN0b3IoKSB7XG5cblx0XHR0aGlzLm1pbiA9IEluZmluaXR5O1xuXHRcdHRoaXMubWF4ID0gLSBJbmZpbml0eTtcblxuXHR9XG5cblx0c2V0RnJvbVBvaW50c0ZpZWxkKCBwb2ludHMsIGZpZWxkICkge1xuXG5cdFx0bGV0IG1pbiA9IEluZmluaXR5O1xuXHRcdGxldCBtYXggPSAtIEluZmluaXR5O1xuXHRcdGZvciAoIGxldCBpID0gMCwgbCA9IHBvaW50cy5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBwID0gcG9pbnRzWyBpIF07XG5cdFx0XHRjb25zdCB2YWwgPSBwWyBmaWVsZCBdO1xuXHRcdFx0bWluID0gdmFsIDwgbWluID8gdmFsIDogbWluO1xuXHRcdFx0bWF4ID0gdmFsID4gbWF4ID8gdmFsIDogbWF4O1xuXG5cdFx0fVxuXG5cdFx0dGhpcy5taW4gPSBtaW47XG5cdFx0dGhpcy5tYXggPSBtYXg7XG5cblx0fVxuXG5cdHNldEZyb21Qb2ludHMoIGF4aXMsIHBvaW50cyApIHtcblxuXHRcdGxldCBtaW4gPSBJbmZpbml0eTtcblx0XHRsZXQgbWF4ID0gLSBJbmZpbml0eTtcblx0XHRmb3IgKCBsZXQgaSA9IDAsIGwgPSBwb2ludHMubGVuZ3RoOyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0Y29uc3QgcCA9IHBvaW50c1sgaSBdO1xuXHRcdFx0Y29uc3QgdmFsID0gYXhpcy5kb3QoIHAgKTtcblx0XHRcdG1pbiA9IHZhbCA8IG1pbiA/IHZhbCA6IG1pbjtcblx0XHRcdG1heCA9IHZhbCA+IG1heCA/IHZhbCA6IG1heDtcblxuXHRcdH1cblxuXHRcdHRoaXMubWluID0gbWluO1xuXHRcdHRoaXMubWF4ID0gbWF4O1xuXG5cdH1cblxuXHRpc1NlcGFyYXRlZCggb3RoZXIgKSB7XG5cblx0XHRyZXR1cm4gdGhpcy5taW4gPiBvdGhlci5tYXggfHwgb3RoZXIubWluID4gdGhpcy5tYXg7XG5cblx0fVxuXG59XG5cblNlcGFyYXRpbmdBeGlzQm91bmRzLnByb3RvdHlwZS5zZXRGcm9tQm94ID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Y29uc3QgcCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRyZXR1cm4gZnVuY3Rpb24gc2V0RnJvbUJveCggYXhpcywgYm94ICkge1xuXG5cdFx0Y29uc3QgYm94TWluID0gYm94Lm1pbjtcblx0XHRjb25zdCBib3hNYXggPSBib3gubWF4O1xuXHRcdGxldCBtaW4gPSBJbmZpbml0eTtcblx0XHRsZXQgbWF4ID0gLSBJbmZpbml0eTtcblx0XHRmb3IgKCBsZXQgeCA9IDA7IHggPD0gMTsgeCArKyApIHtcblxuXHRcdFx0Zm9yICggbGV0IHkgPSAwOyB5IDw9IDE7IHkgKysgKSB7XG5cblx0XHRcdFx0Zm9yICggbGV0IHogPSAwOyB6IDw9IDE7IHogKysgKSB7XG5cblx0XHRcdFx0XHRwLnggPSBib3hNaW4ueCAqIHggKyBib3hNYXgueCAqICggMSAtIHggKTtcblx0XHRcdFx0XHRwLnkgPSBib3hNaW4ueSAqIHkgKyBib3hNYXgueSAqICggMSAtIHkgKTtcblx0XHRcdFx0XHRwLnogPSBib3hNaW4ueiAqIHogKyBib3hNYXgueiAqICggMSAtIHogKTtcblxuXHRcdFx0XHRcdGNvbnN0IHZhbCA9IGF4aXMuZG90KCBwICk7XG5cdFx0XHRcdFx0bWluID0gTWF0aC5taW4oIHZhbCwgbWluICk7XG5cdFx0XHRcdFx0bWF4ID0gTWF0aC5tYXgoIHZhbCwgbWF4ICk7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHR0aGlzLm1pbiA9IG1pbjtcblx0XHR0aGlzLm1heCA9IG1heDtcblxuXHR9O1xuXG59ICkoKTtcblxuZXhwb3J0IGNvbnN0IGFyZUludGVyc2VjdGluZyA9ICggZnVuY3Rpb24gKCkge1xuXG5cdGNvbnN0IGNhY2hlU2F0Qm91bmRzID0gLyogQF9fUFVSRV9fICovIG5ldyBTZXBhcmF0aW5nQXhpc0JvdW5kcygpO1xuXHRyZXR1cm4gZnVuY3Rpb24gYXJlSW50ZXJzZWN0aW5nKCBzaGFwZTEsIHNoYXBlMiApIHtcblxuXHRcdGNvbnN0IHBvaW50czEgPSBzaGFwZTEucG9pbnRzO1xuXHRcdGNvbnN0IHNhdEF4ZXMxID0gc2hhcGUxLnNhdEF4ZXM7XG5cdFx0Y29uc3Qgc2F0Qm91bmRzMSA9IHNoYXBlMS5zYXRCb3VuZHM7XG5cblx0XHRjb25zdCBwb2ludHMyID0gc2hhcGUyLnBvaW50cztcblx0XHRjb25zdCBzYXRBeGVzMiA9IHNoYXBlMi5zYXRBeGVzO1xuXHRcdGNvbnN0IHNhdEJvdW5kczIgPSBzaGFwZTIuc2F0Qm91bmRzO1xuXG5cdFx0Ly8gY2hlY2sgYXhlcyBvZiB0aGUgZmlyc3Qgc2hhcGVcblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBzYiA9IHNhdEJvdW5kczFbIGkgXTtcblx0XHRcdGNvbnN0IHNhID0gc2F0QXhlczFbIGkgXTtcblx0XHRcdGNhY2hlU2F0Qm91bmRzLnNldEZyb21Qb2ludHMoIHNhLCBwb2ludHMyICk7XG5cdFx0XHRpZiAoIHNiLmlzU2VwYXJhdGVkKCBjYWNoZVNhdEJvdW5kcyApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdFx0Ly8gY2hlY2sgYXhlcyBvZiB0aGUgc2Vjb25kIHNoYXBlXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0Y29uc3Qgc2IgPSBzYXRCb3VuZHMyWyBpIF07XG5cdFx0XHRjb25zdCBzYSA9IHNhdEF4ZXMyWyBpIF07XG5cdFx0XHRjYWNoZVNhdEJvdW5kcy5zZXRGcm9tUG9pbnRzKCBzYSwgcG9pbnRzMSApO1xuXHRcdFx0aWYgKCBzYi5pc1NlcGFyYXRlZCggY2FjaGVTYXRCb3VuZHMgKSApIHJldHVybiBmYWxzZTtcblxuXHRcdH1cblxuXHR9O1xuXG59ICkoKTtcbiIsICIvKiogQGltcG9ydCB7IFNwaGVyZSB9IGZyb20gJ3RocmVlJyAqL1xuaW1wb3J0IHsgVHJpYW5nbGUsIFZlY3RvcjMsIFZlY3RvcjIsIExpbmUzLCBQbGFuZSB9IGZyb20gJ3RocmVlJztcbmltcG9ydCB7IFNlcGFyYXRpbmdBeGlzQm91bmRzIH0gZnJvbSAnLi9TZXBhcmF0aW5nQXhpc0JvdW5kcy5qcyc7XG5pbXBvcnQgeyBjbG9zZXN0UG9pbnRzU2VnbWVudFRvU2VnbWVudCwgc3BoZXJlSW50ZXJzZWN0VHJpYW5nbGUgfSBmcm9tICcuL01hdGhVdGlsaXRpZXMuanMnO1xuXG5jb25zdCBjb21wb25lbnRLZXlzID0gWyAneCcsICd5JywgJ3onIF07XG5jb25zdCBaRVJPX0VQU0lMT04gPSAxZS0xNTtcbmNvbnN0IFpFUk9fRVBTSUxPTl9TUVIgPSBaRVJPX0VQU0lMT04gKiBaRVJPX0VQU0lMT047XG5mdW5jdGlvbiBpc05lYXJaZXJvKCB2YWx1ZSApIHtcblxuXHRyZXR1cm4gTWF0aC5hYnMoIHZhbHVlICkgPCBaRVJPX0VQU0lMT047XG5cbn1cblxuLyoqXG4gKiBBbiBleHRlbmRlZCB2ZXJzaW9uIG9mIHRocmVlLmpzJyBUcmlhbmdsZSBjbGFzcy4gQSB2YXJpZXR5IG9mIGRlcml2YXRpdmUgdmFsdWVzIGFyZSBjYWNoZWQgb25cbiAqIHRoZSBvYmplY3QgdG8gYWNjZWxlcmF0ZSB0aGUgaW50ZXJzZWN0aW9uIGZ1bmN0aW9ucy4gYC5uZWVkc1VwZGF0ZWAgbXVzdCBiZSBzZXQgdG8gdHJ1ZSB3aGVuXG4gKiBtb2RpZnlpbmcgdGhlIHRyaWFuZ2xlIHBhcmFtZXRlcnMuXG4gKiBAZXh0ZW5kcyBUcmlhbmdsZVxuICovXG5leHBvcnQgY2xhc3MgRXh0ZW5kZWRUcmlhbmdsZSBleHRlbmRzIFRyaWFuZ2xlIHtcblxuXHRjb25zdHJ1Y3RvciggLi4uYXJncyApIHtcblxuXHRcdHN1cGVyKCAuLi5hcmdzICk7XG5cblx0XHR0aGlzLmlzRXh0ZW5kZWRUcmlhbmdsZSA9IHRydWU7XG5cdFx0dGhpcy5zYXRBeGVzID0gbmV3IEFycmF5KCA0ICkuZmlsbCgpLm1hcCggKCkgPT4gbmV3IFZlY3RvcjMoKSApO1xuXHRcdHRoaXMuc2F0Qm91bmRzID0gbmV3IEFycmF5KCA0ICkuZmlsbCgpLm1hcCggKCkgPT4gbmV3IFNlcGFyYXRpbmdBeGlzQm91bmRzKCkgKTtcblx0XHR0aGlzLnBvaW50cyA9IFsgdGhpcy5hLCB0aGlzLmIsIHRoaXMuYyBdO1xuXHRcdHRoaXMucGxhbmUgPSBuZXcgUGxhbmUoKTtcblx0XHR0aGlzLmlzRGVnZW5lcmF0ZUludG9TZWdtZW50ID0gZmFsc2U7XG5cdFx0dGhpcy5pc0RlZ2VuZXJhdGVJbnRvUG9pbnQgPSBmYWxzZTtcblx0XHR0aGlzLmRlZ2VuZXJhdGVTZWdtZW50ID0gbmV3IExpbmUzKCk7XG5cblx0XHQvKipcblx0XHQgKiBJbmRpY2F0ZXMgdGhhdCB0aGUgdHJpYW5nbGUgZmllbGRzIGhhdmUgY2hhbmdlZCBzbyBjYWNoZWQgdmFyaWFibGVzIHRvIGFjY2VsZXJhdGUgb3RoZXJcblx0XHQgKiBmdW5jdGlvbiBleGVjdXRpb24gY2FuIGJlIHVwZGF0ZWQuIE11c3QgYmUgc2V0IHRvIHRydWUgYWZ0ZXIgbW9kaWZ5aW5nIHRoZSB0cmlhbmdsZVxuXHRcdCAqIGBhYCwgYGJgLCBgY2AgZmllbGRzLlxuXHRcdCAqIEB0eXBlIHtib29sZWFufVxuXHRcdCAqL1xuXHRcdHRoaXMubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdH1cblxuXHQvKipcblx0ICogUmV0dXJucyB3aGV0aGVyIHRoZSB0cmlhbmdsZSBpbnRlcnNlY3RzIHRoZSBnaXZlbiBzcGhlcmUuXG5cdCAqIEBwYXJhbSB7U3BoZXJlfSBzcGhlcmVcblx0ICogQHJldHVybnMge2Jvb2xlYW59XG5cdCAqL1xuXHRpbnRlcnNlY3RzU3BoZXJlKCBzcGhlcmUgKSB7XG5cblx0XHRyZXR1cm4gc3BoZXJlSW50ZXJzZWN0VHJpYW5nbGUoIHNwaGVyZSwgdGhpcyApO1xuXG5cdH1cblxuXHR1cGRhdGUoKSB7XG5cblx0XHRjb25zdCBhID0gdGhpcy5hO1xuXHRcdGNvbnN0IGIgPSB0aGlzLmI7XG5cdFx0Y29uc3QgYyA9IHRoaXMuYztcblx0XHRjb25zdCBwb2ludHMgPSB0aGlzLnBvaW50cztcblxuXHRcdGNvbnN0IHNhdEF4ZXMgPSB0aGlzLnNhdEF4ZXM7XG5cdFx0Y29uc3Qgc2F0Qm91bmRzID0gdGhpcy5zYXRCb3VuZHM7XG5cblx0XHRjb25zdCBheGlzMCA9IHNhdEF4ZXNbIDAgXTtcblx0XHRjb25zdCBzYWIwID0gc2F0Qm91bmRzWyAwIF07XG5cdFx0dGhpcy5nZXROb3JtYWwoIGF4aXMwICk7XG5cdFx0c2FiMC5zZXRGcm9tUG9pbnRzKCBheGlzMCwgcG9pbnRzICk7XG5cblx0XHRjb25zdCBheGlzMSA9IHNhdEF4ZXNbIDEgXTtcblx0XHRjb25zdCBzYWIxID0gc2F0Qm91bmRzWyAxIF07XG5cdFx0YXhpczEuc3ViVmVjdG9ycyggYSwgYiApO1xuXHRcdHNhYjEuc2V0RnJvbVBvaW50cyggYXhpczEsIHBvaW50cyApO1xuXG5cdFx0Y29uc3QgYXhpczIgPSBzYXRBeGVzWyAyIF07XG5cdFx0Y29uc3Qgc2FiMiA9IHNhdEJvdW5kc1sgMiBdO1xuXHRcdGF4aXMyLnN1YlZlY3RvcnMoIGIsIGMgKTtcblx0XHRzYWIyLnNldEZyb21Qb2ludHMoIGF4aXMyLCBwb2ludHMgKTtcblxuXHRcdGNvbnN0IGF4aXMzID0gc2F0QXhlc1sgMyBdO1xuXHRcdGNvbnN0IHNhYjMgPSBzYXRCb3VuZHNbIDMgXTtcblx0XHRheGlzMy5zdWJWZWN0b3JzKCBjLCBhICk7XG5cdFx0c2FiMy5zZXRGcm9tUG9pbnRzKCBheGlzMywgcG9pbnRzICk7XG5cblx0XHRjb25zdCBsZW5ndGhBQiA9IGF4aXMxLmxlbmd0aCgpO1xuXHRcdGNvbnN0IGxlbmd0aEJDID0gYXhpczIubGVuZ3RoKCk7XG5cdFx0Y29uc3QgbGVuZ3RoQ0EgPSBheGlzMy5sZW5ndGgoKTtcblxuXHRcdHRoaXMuaXNEZWdlbmVyYXRlSW50b1BvaW50ID0gZmFsc2U7XG5cdFx0dGhpcy5pc0RlZ2VuZXJhdGVJbnRvU2VnbWVudCA9IGZhbHNlO1xuXG5cdFx0aWYgKCBsZW5ndGhBQiA8IFpFUk9fRVBTSUxPTiApIHtcblxuXHRcdFx0aWYgKCBsZW5ndGhCQyA8IFpFUk9fRVBTSUxPTiB8fCBsZW5ndGhDQSA8IFpFUk9fRVBTSUxPTiApIHtcblxuXHRcdFx0XHR0aGlzLmlzRGVnZW5lcmF0ZUludG9Qb2ludCA9IHRydWU7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0dGhpcy5pc0RlZ2VuZXJhdGVJbnRvU2VnbWVudCA9IHRydWU7XG5cdFx0XHRcdHRoaXMuZGVnZW5lcmF0ZVNlZ21lbnQuc3RhcnQuY29weSggYSApO1xuXHRcdFx0XHR0aGlzLmRlZ2VuZXJhdGVTZWdtZW50LmVuZC5jb3B5KCBjICk7XG5cblx0XHRcdH1cblxuXHRcdH0gZWxzZSBpZiAoIGxlbmd0aEJDIDwgWkVST19FUFNJTE9OICkge1xuXG5cdFx0XHRpZiAoIGxlbmd0aENBIDwgWkVST19FUFNJTE9OICkge1xuXG5cdFx0XHRcdHRoaXMuaXNEZWdlbmVyYXRlSW50b1BvaW50ID0gdHJ1ZTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHR0aGlzLmlzRGVnZW5lcmF0ZUludG9TZWdtZW50ID0gdHJ1ZTtcblx0XHRcdFx0dGhpcy5kZWdlbmVyYXRlU2VnbWVudC5zdGFydC5jb3B5KCBiICk7XG5cdFx0XHRcdHRoaXMuZGVnZW5lcmF0ZVNlZ21lbnQuZW5kLmNvcHkoIGEgKTtcblxuXHRcdFx0fVxuXG5cdFx0fSBlbHNlIGlmICggbGVuZ3RoQ0EgPCBaRVJPX0VQU0lMT04gKSB7XG5cblx0XHRcdHRoaXMuaXNEZWdlbmVyYXRlSW50b1NlZ21lbnQgPSB0cnVlO1xuXHRcdFx0dGhpcy5kZWdlbmVyYXRlU2VnbWVudC5zdGFydC5jb3B5KCBjICk7XG5cdFx0XHR0aGlzLmRlZ2VuZXJhdGVTZWdtZW50LmVuZC5jb3B5KCBiICk7XG5cblx0XHR9XG5cblx0XHR0aGlzLnBsYW5lLnNldEZyb21Ob3JtYWxBbmRDb3BsYW5hclBvaW50KCBheGlzMCwgYSApO1xuXG5cdFx0dGhpcy5uZWVkc1VwZGF0ZSA9IGZhbHNlO1xuXG5cdH1cblxufVxuXG4vKipcbiAqIFJldHVybnMgdGhlIGRpc3RhbmNlIHRvIHRoZSBwcm92aWRlZCBsaW5lIHNlZ21lbnQuIGB0YXJnZXQxYCBhbmQgYHRhcmdldDJgIGFyZSBzZXQgdG8gdGhlXG4gKiBjbG9zZXN0IHBvaW50cyBvbiB0aGUgdHJpYW5nbGUgYW5kIHNlZ21lbnQgcmVzcGVjdGl2ZWx5LlxuICogQGZ1bmN0aW9uXG4gKiBAcGFyYW0ge0xpbmUzfSBzZWdtZW50XG4gKiBAcGFyYW0ge1ZlY3RvcjN9IFt0YXJnZXQxXVxuICogQHBhcmFtIHtWZWN0b3IzfSBbdGFyZ2V0Ml1cbiAqIEByZXR1cm5zIHtudW1iZXJ9XG4gKi9cbkV4dGVuZGVkVHJpYW5nbGUucHJvdG90eXBlLmNsb3Nlc3RQb2ludFRvU2VnbWVudCA9ICggZnVuY3Rpb24gKCkge1xuXG5cdGNvbnN0IHBvaW50MSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBwb2ludDIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0Y29uc3QgZWRnZSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTGluZTMoKTtcblxuXHRyZXR1cm4gZnVuY3Rpb24gZGlzdGFuY2VUb1NlZ21lbnQoIHNlZ21lbnQsIHRhcmdldDEgPSBudWxsLCB0YXJnZXQyID0gbnVsbCApIHtcblxuXHRcdGlmICggdGhpcy5uZWVkc1VwZGF0ZSApIHtcblxuXHRcdFx0dGhpcy51cGRhdGUoKTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IHsgc3RhcnQsIGVuZCB9ID0gc2VnbWVudDtcblx0XHRjb25zdCBwb2ludHMgPSB0aGlzLnBvaW50cztcblx0XHRsZXQgZGlzdFNxO1xuXHRcdGxldCBjbG9zZXN0RGlzdGFuY2VTcSA9IEluZmluaXR5O1xuXG5cdFx0Y29uc3Qgc3RhcnREaXN0ID0gdGhpcy5wbGFuZS5kaXN0YW5jZVRvUG9pbnQoIHN0YXJ0ICk7XG5cdFx0Y29uc3QgZW5kRGlzdCA9IHRoaXMucGxhbmUuZGlzdGFuY2VUb1BvaW50KCBlbmQgKTtcblx0XHRpZiAoXG5cdFx0XHRzdGFydERpc3QgKiBlbmREaXN0IDwgMCAmJlxuXHRcdFx0dGhpcy5wbGFuZS5pbnRlcnNlY3RMaW5lKCBzZWdtZW50LCBwb2ludDEgKSAhPT0gbnVsbCAmJlxuXHRcdFx0dGhpcy5jb250YWluc1BvaW50KCBwb2ludDEgKVxuXHRcdCkge1xuXG5cdFx0XHRpZiAoIHRhcmdldDEgKSB0YXJnZXQxLmNvcHkoIHBvaW50MSApO1xuXHRcdFx0aWYgKCB0YXJnZXQyICkgdGFyZ2V0Mi5jb3B5KCBwb2ludDEgKTtcblx0XHRcdHJldHVybiAwO1xuXG5cdFx0fVxuXG5cdFx0Ly8gY2hlY2sgdGhlIHRyaWFuZ2xlIGVkZ2VzXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0Y29uc3QgbmV4dGkgPSAoIGkgKyAxICkgJSAzO1xuXHRcdFx0ZWRnZS5zdGFydC5jb3B5KCBwb2ludHNbIGkgXSApO1xuXHRcdFx0ZWRnZS5lbmQuY29weSggcG9pbnRzWyBuZXh0aSBdICk7XG5cblx0XHRcdGNsb3Nlc3RQb2ludHNTZWdtZW50VG9TZWdtZW50KCBlZGdlLCBzZWdtZW50LCBwb2ludDEsIHBvaW50MiApO1xuXG5cdFx0XHRkaXN0U3EgPSBwb2ludDEuZGlzdGFuY2VUb1NxdWFyZWQoIHBvaW50MiApO1xuXHRcdFx0aWYgKCBkaXN0U3EgPCBjbG9zZXN0RGlzdGFuY2VTcSApIHtcblxuXHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VTcSA9IGRpc3RTcTtcblx0XHRcdFx0aWYgKCB0YXJnZXQxICkgdGFyZ2V0MS5jb3B5KCBwb2ludDEgKTtcblx0XHRcdFx0aWYgKCB0YXJnZXQyICkgdGFyZ2V0Mi5jb3B5KCBwb2ludDIgKTtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0Ly8gY2hlY2sgZW5kIHBvaW50c1xuXHRcdHRoaXMuY2xvc2VzdFBvaW50VG9Qb2ludCggc3RhcnQsIHBvaW50MSApO1xuXHRcdGRpc3RTcSA9IHN0YXJ0LmRpc3RhbmNlVG9TcXVhcmVkKCBwb2ludDEgKTtcblx0XHRpZiAoIGRpc3RTcSA8IGNsb3Nlc3REaXN0YW5jZVNxICkge1xuXG5cdFx0XHRjbG9zZXN0RGlzdGFuY2VTcSA9IGRpc3RTcTtcblx0XHRcdGlmICggdGFyZ2V0MSApIHRhcmdldDEuY29weSggcG9pbnQxICk7XG5cdFx0XHRpZiAoIHRhcmdldDIgKSB0YXJnZXQyLmNvcHkoIHN0YXJ0ICk7XG5cblx0XHR9XG5cblx0XHR0aGlzLmNsb3Nlc3RQb2ludFRvUG9pbnQoIGVuZCwgcG9pbnQxICk7XG5cdFx0ZGlzdFNxID0gZW5kLmRpc3RhbmNlVG9TcXVhcmVkKCBwb2ludDEgKTtcblx0XHRpZiAoIGRpc3RTcSA8IGNsb3Nlc3REaXN0YW5jZVNxICkge1xuXG5cdFx0XHRjbG9zZXN0RGlzdGFuY2VTcSA9IGRpc3RTcTtcblx0XHRcdGlmICggdGFyZ2V0MSApIHRhcmdldDEuY29weSggcG9pbnQxICk7XG5cdFx0XHRpZiAoIHRhcmdldDIgKSB0YXJnZXQyLmNvcHkoIGVuZCApO1xuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIE1hdGguc3FydCggY2xvc2VzdERpc3RhbmNlU3EgKTtcblxuXHR9O1xuXG59ICkoKTtcblxuLyoqXG4gKiBSZXR1cm5zIHdoZXRoZXIgdGhlIHRyaWFuZ2xlcyBpbnRlcnNlY3QuIGB0YXJnZXRgIGlzIHNldCB0byB0aGUgbGluZSBzZWdtZW50IHJlcHJlc2VudGluZ1xuICogdGhlIGludGVyc2VjdGlvbi5cbiAqIEBmdW5jdGlvblxuICogQHBhcmFtIHtUcmlhbmdsZX0gb3RoZXJcbiAqIEBwYXJhbSB7TGluZTN9IFt0YXJnZXRdXG4gKiBAcGFyYW0ge2Jvb2xlYW59IFtzdXBwcmVzc0xvZz1mYWxzZV1cbiAqIEByZXR1cm5zIHtib29sZWFufVxuICovXG5FeHRlbmRlZFRyaWFuZ2xlLnByb3RvdHlwZS5pbnRlcnNlY3RzVHJpYW5nbGUgPSAoIGZ1bmN0aW9uICgpIHtcblxuXHRjb25zdCBzYVRyaTIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEV4dGVuZGVkVHJpYW5nbGUoKTtcblx0Y29uc3QgY2FjaGVkU2F0Qm91bmRzID0gLyogQF9fUFVSRV9fICovIG5ldyBTZXBhcmF0aW5nQXhpc0JvdW5kcygpO1xuXHRjb25zdCBjYWNoZWRTYXRCb3VuZHMyID0gLyogQF9fUFVSRV9fICovIG5ldyBTZXBhcmF0aW5nQXhpc0JvdW5kcygpO1xuXHRjb25zdCB0bXBWZWMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0Y29uc3QgZGlyMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBkaXIyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IHRlbXBEaXIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0Y29uc3QgZWRnZTEgPSAvKiBAX19QVVJFX18gKi8gbmV3IExpbmUzKCk7XG5cdGNvbnN0IGVkZ2UyID0gLyogQF9fUFVSRV9fICovIG5ldyBMaW5lMygpO1xuXHRjb25zdCB0ZW1wUG9pbnQgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0Y29uc3QgYm91bmRzMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMigpO1xuXHRjb25zdCBib3VuZHMyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IyKCk7XG5cblx0ZnVuY3Rpb24gY29wbGFuYXJJbnRlcnNlY3RzVHJpYW5nbGUoIHNlbGYsIG90aGVyLCB0YXJnZXQsIHN1cHByZXNzTG9nICkge1xuXG5cdFx0Ly8gUGVyZm9ybSBzZXBhcmF0aW5nIGF4aXMgaW50ZXJzZWN0aW9uIHRlc3Qgb25seSBmb3IgY29wbGFuYXIgdHJpYW5nbGVzXG5cdFx0Ly8gVGhlcmUgc2hvdWxkIGJlIGF0IGxlYXN0IG9uZSBub24tZGVnZW5lcmF0ZSB0cmlhbmdsZSB3aGVuIGNhbGxpbmcgdGhpc1xuXHRcdC8vIE90aGVyd2lzZSB3ZSB3b24ndCBrbm93IHRoZSBwbGFuZSBub3JtYWxcblx0XHRjb25zdCBwbGFuZU5vcm1hbCA9IHRtcFZlYztcblx0XHRpZiAoICEgc2VsZi5pc0RlZ2VuZXJhdGVJbnRvUG9pbnQgJiYgISBzZWxmLmlzRGVnZW5lcmF0ZUludG9TZWdtZW50ICkge1xuXG5cdFx0XHRwbGFuZU5vcm1hbC5jb3B5KCBzZWxmLnBsYW5lLm5vcm1hbCApO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0cGxhbmVOb3JtYWwuY29weSggb3RoZXIucGxhbmUubm9ybWFsICk7XG5cblx0XHR9XG5cblx0XHRjb25zdCBzYXRCb3VuZHMxID0gc2VsZi5zYXRCb3VuZHM7XG5cdFx0Y29uc3Qgc2F0QXhlczEgPSBzZWxmLnNhdEF4ZXM7XG5cdFx0Zm9yICggbGV0IGkgPSAxOyBpIDwgNDsgaSArKyApIHtcblxuXHRcdFx0Y29uc3Qgc2IgPSBzYXRCb3VuZHMxWyBpIF07XG5cdFx0XHRjb25zdCBzYSA9IHNhdEF4ZXMxWyBpIF07XG5cdFx0XHRjYWNoZWRTYXRCb3VuZHMuc2V0RnJvbVBvaW50cyggc2EsIG90aGVyLnBvaW50cyApO1xuXHRcdFx0aWYgKCBzYi5pc1NlcGFyYXRlZCggY2FjaGVkU2F0Qm91bmRzICkgKSByZXR1cm4gZmFsc2U7XG5cblx0XHRcdHRlbXBEaXIuY29weSggcGxhbmVOb3JtYWwgKS5jcm9zcyggc2EgKTtcblx0XHRcdGNhY2hlZFNhdEJvdW5kcy5zZXRGcm9tUG9pbnRzKCB0ZW1wRGlyLCBzZWxmLnBvaW50cyApO1xuXHRcdFx0Y2FjaGVkU2F0Qm91bmRzMi5zZXRGcm9tUG9pbnRzKCB0ZW1wRGlyLCBvdGhlci5wb2ludHMgKTtcblx0XHRcdGlmICggY2FjaGVkU2F0Qm91bmRzLmlzU2VwYXJhdGVkKCBjYWNoZWRTYXRCb3VuZHMyICkgKSByZXR1cm4gZmFsc2U7XG5cblx0XHR9XG5cblx0XHRjb25zdCBzYXRCb3VuZHMyID0gb3RoZXIuc2F0Qm91bmRzO1xuXHRcdGNvbnN0IHNhdEF4ZXMyID0gb3RoZXIuc2F0QXhlcztcblx0XHRmb3IgKCBsZXQgaSA9IDE7IGkgPCA0OyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBzYiA9IHNhdEJvdW5kczJbIGkgXTtcblx0XHRcdGNvbnN0IHNhID0gc2F0QXhlczJbIGkgXTtcblx0XHRcdGNhY2hlZFNhdEJvdW5kcy5zZXRGcm9tUG9pbnRzKCBzYSwgc2VsZi5wb2ludHMgKTtcblx0XHRcdGlmICggc2IuaXNTZXBhcmF0ZWQoIGNhY2hlZFNhdEJvdW5kcyApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0XHR0ZW1wRGlyLmNyb3NzVmVjdG9ycyggcGxhbmVOb3JtYWwsIHNhICk7XG5cdFx0XHRjYWNoZWRTYXRCb3VuZHMuc2V0RnJvbVBvaW50cyggdGVtcERpciwgc2VsZi5wb2ludHMgKTtcblx0XHRcdGNhY2hlZFNhdEJvdW5kczIuc2V0RnJvbVBvaW50cyggdGVtcERpciwgb3RoZXIucG9pbnRzICk7XG5cdFx0XHRpZiAoIGNhY2hlZFNhdEJvdW5kcy5pc1NlcGFyYXRlZCggY2FjaGVkU2F0Qm91bmRzMiApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCB0YXJnZXQgKSB7XG5cblx0XHRcdC8vIFRPRE8gZmluZCB0d28gcG9pbnRzIHRoYXQgaW50ZXJzZWN0IG9uIHRoZSBlZGdlcyBhbmQgbWFrZSB0aGF0IHRoZSByZXN1bHRcblx0XHRcdGlmICggISBzdXBwcmVzc0xvZyApIHtcblxuXHRcdFx0XHRjb25zb2xlLndhcm4oICdFeHRlbmRlZFRyaWFuZ2xlLmludGVyc2VjdHNUcmlhbmdsZTogVHJpYW5nbGVzIGFyZSBjb3BsYW5hciB3aGljaCBkb2VzIG5vdCBzdXBwb3J0IGFuIG91dHB1dCBlZGdlLiBTZXR0aW5nIGVkZ2UgdG8gMCwgMCwgMC4nICk7XG5cblx0XHRcdH1cblxuXHRcdFx0dGFyZ2V0LnN0YXJ0LnNldCggMCwgMCwgMCApO1xuXHRcdFx0dGFyZ2V0LmVuZC5zZXQoIDAsIDAsIDAgKTtcblxuXHRcdH1cblxuXHRcdHJldHVybiB0cnVlO1xuXG5cdH1cblxuXHRmdW5jdGlvbiBmaW5kU2luZ2xlQm91bmRzKCBhLCBiLCBjLCBhUHJvaiwgYlByb2osIGNQcm9qLCBhRGlzdCwgYkRpc3QsIGNEaXN0LCBib3VuZHMsIGVkZ2UgKSB7XG5cblx0XHRsZXQgdCA9IGFEaXN0IC8gKCBhRGlzdCAtIGJEaXN0ICk7XG5cdFx0Ym91bmRzLnggPSBhUHJvaiArICggYlByb2ogLSBhUHJvaiApICogdDtcblx0XHRlZGdlLnN0YXJ0LnN1YlZlY3RvcnMoIGIsIGEgKS5tdWx0aXBseVNjYWxhciggdCApLmFkZCggYSApO1xuXG5cdFx0dCA9IGFEaXN0IC8gKCBhRGlzdCAtIGNEaXN0ICk7XG5cdFx0Ym91bmRzLnkgPSBhUHJvaiArICggY1Byb2ogLSBhUHJvaiApICogdDtcblx0XHRlZGdlLmVuZC5zdWJWZWN0b3JzKCBjLCBhICkubXVsdGlwbHlTY2FsYXIoIHQgKS5hZGQoIGEgKTtcblxuXHR9XG5cblx0LyoqXG5cdCAqIENhbGN1bGF0ZXMgaW50ZXJzZWN0aW9uIHNlZ21lbnQgb2YgYSB0cmlhbmdsZSB3aXRoIGludGVyc2VjdGlvbiBsaW5lLlxuXHQgKiBJbnRlcnNlY3Rpb24gbGluZSBpcyBzbmFwcGVkIHRvIGl0cyBiaWdnZXN0IGNvbXBvbmVudC5cblx0ICogQW5kIHRyaWFuZ2xlIHBvaW50cyBhcmUgcGFzc2VkIGFzIGEgcHJvamVjdGlvbiBvbiB0aGF0IGNvbXBvbmVudC5cblx0ICogQHJldHVybnMge2Jvb2xlYW59IHdoZXRoZXIgdGhpcyBpcyBhIGNvcGxhbmFyIGNhc2Ugb3Igbm90XG5cdCAqL1xuXHRmdW5jdGlvbiBmaW5kSW50ZXJzZWN0aW9uTGluZUJvdW5kcyggc2VsZiwgYVByb2osIGJQcm9qLCBjUHJvaiwgYWJEaXN0LCBhY0Rpc3QsIGFEaXN0LCBiRGlzdCwgY0Rpc3QsIGJvdW5kcywgZWRnZSApIHtcblxuXHRcdGlmICggYWJEaXN0ID4gMCApIHtcblxuXHRcdFx0Ly8gdGhlbiBiY0Rpc3QgPCAwXG5cdFx0XHRmaW5kU2luZ2xlQm91bmRzKCBzZWxmLmMsIHNlbGYuYSwgc2VsZi5iLCBjUHJvaiwgYVByb2osIGJQcm9qLCBjRGlzdCwgYURpc3QsIGJEaXN0LCBib3VuZHMsIGVkZ2UgKTtcblxuXHRcdH0gZWxzZSBpZiAoIGFjRGlzdCA+IDAgKSB7XG5cblx0XHRcdGZpbmRTaW5nbGVCb3VuZHMoIHNlbGYuYiwgc2VsZi5hLCBzZWxmLmMsIGJQcm9qLCBhUHJvaiwgY1Byb2osIGJEaXN0LCBhRGlzdCwgY0Rpc3QsIGJvdW5kcywgZWRnZSApO1xuXG5cdFx0fSBlbHNlIGlmICggYkRpc3QgKiBjRGlzdCA+IDAgfHwgYURpc3QgIT0gMCApIHtcblxuXHRcdFx0ZmluZFNpbmdsZUJvdW5kcyggc2VsZi5hLCBzZWxmLmIsIHNlbGYuYywgYVByb2osIGJQcm9qLCBjUHJvaiwgYURpc3QsIGJEaXN0LCBjRGlzdCwgYm91bmRzLCBlZGdlICk7XG5cblx0XHR9IGVsc2UgaWYgKCBiRGlzdCAhPSAwICkge1xuXG5cdFx0XHRmaW5kU2luZ2xlQm91bmRzKCBzZWxmLmIsIHNlbGYuYSwgc2VsZi5jLCBiUHJvaiwgYVByb2osIGNQcm9qLCBiRGlzdCwgYURpc3QsIGNEaXN0LCBib3VuZHMsIGVkZ2UgKTtcblxuXHRcdH0gZWxzZSBpZiAoIGNEaXN0ICE9IDAgKSB7XG5cblx0XHRcdGZpbmRTaW5nbGVCb3VuZHMoIHNlbGYuYywgc2VsZi5hLCBzZWxmLmIsIGNQcm9qLCBhUHJvaiwgYlByb2osIGNEaXN0LCBhRGlzdCwgYkRpc3QsIGJvdW5kcywgZWRnZSApO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gZmFsc2U7XG5cblx0fVxuXG5cdGZ1bmN0aW9uIGludGVyc2VjdFRyaWFuZ2xlU2VnbWVudCggdHJpYW5nbGUsIGRlZ2VuZXJhdGVUcmlhbmdsZSwgdGFyZ2V0LCBzdXBwcmVzc0xvZyApIHtcblxuXHRcdGNvbnN0IHNlZ21lbnQgPSBkZWdlbmVyYXRlVHJpYW5nbGUuZGVnZW5lcmF0ZVNlZ21lbnQ7XG5cdFx0Y29uc3Qgc3RhcnREaXN0ID0gdHJpYW5nbGUucGxhbmUuZGlzdGFuY2VUb1BvaW50KCBzZWdtZW50LnN0YXJ0ICk7XG5cdFx0Y29uc3QgZW5kRGlzdCA9IHRyaWFuZ2xlLnBsYW5lLmRpc3RhbmNlVG9Qb2ludCggc2VnbWVudC5lbmQgKTtcblx0XHRpZiAoIGlzTmVhclplcm8oIHN0YXJ0RGlzdCApICkge1xuXG5cdFx0XHRpZiAoIGlzTmVhclplcm8oIGVuZERpc3QgKSApIHtcblxuXHRcdFx0XHRyZXR1cm4gY29wbGFuYXJJbnRlcnNlY3RzVHJpYW5nbGUoIHRyaWFuZ2xlLCBkZWdlbmVyYXRlVHJpYW5nbGUsIHRhcmdldCwgc3VwcHJlc3NMb2cgKTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHQvLyBJcyB0aGlzIGZpbmUgdG8gbW9kaWZ5IHRhcmdldCBldmVuIGlmIHRoZXJlIG1pZ2h0IGJlIG5vIGludGVyc2VjdGlvbj9cblx0XHRcdFx0aWYgKCB0YXJnZXQgKSB7XG5cblx0XHRcdFx0XHR0YXJnZXQuc3RhcnQuY29weSggc2VnbWVudC5zdGFydCApO1xuXHRcdFx0XHRcdHRhcmdldC5lbmQuY29weSggc2VnbWVudC5zdGFydCApO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHRyZXR1cm4gdHJpYW5nbGUuY29udGFpbnNQb2ludCggc2VnbWVudC5zdGFydCApO1xuXG5cdFx0XHR9XG5cblx0XHR9IGVsc2UgaWYgKCBpc05lYXJaZXJvKCBlbmREaXN0ICkgKSB7XG5cblx0XHRcdGlmICggdGFyZ2V0ICkge1xuXG5cdFx0XHRcdHRhcmdldC5zdGFydC5jb3B5KCBzZWdtZW50LmVuZCApO1xuXHRcdFx0XHR0YXJnZXQuZW5kLmNvcHkoIHNlZ21lbnQuZW5kICk7XG5cblx0XHRcdH1cblxuXHRcdFx0cmV0dXJuIHRyaWFuZ2xlLmNvbnRhaW5zUG9pbnQoIHNlZ21lbnQuZW5kICk7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRpZiAoIHRyaWFuZ2xlLnBsYW5lLmludGVyc2VjdExpbmUoIHNlZ21lbnQsIHRtcFZlYyApICE9IG51bGwgKSB7XG5cblx0XHRcdFx0aWYgKCB0YXJnZXQgKSB7XG5cblx0XHRcdFx0XHR0YXJnZXQuc3RhcnQuY29weSggdG1wVmVjICk7XG5cdFx0XHRcdFx0dGFyZ2V0LmVuZC5jb3B5KCB0bXBWZWMgKTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdFx0cmV0dXJuIHRyaWFuZ2xlLmNvbnRhaW5zUG9pbnQoIHRtcFZlYyApO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdH1cblxuXHRmdW5jdGlvbiBpbnRlcnNlY3RUcmlhbmdsZVBvaW50KCB0cmlhbmdsZSwgZGVnZW5lcmF0ZVRyaWFuZ2xlLCB0YXJnZXQgKSB7XG5cblx0XHRjb25zdCBwb2ludCA9IGRlZ2VuZXJhdGVUcmlhbmdsZS5hO1xuXG5cdFx0aWYgKCBpc05lYXJaZXJvKCB0cmlhbmdsZS5wbGFuZS5kaXN0YW5jZVRvUG9pbnQoIHBvaW50ICkgKSAmJiB0cmlhbmdsZS5jb250YWluc1BvaW50KCBwb2ludCApICkge1xuXG5cdFx0XHRpZiAoIHRhcmdldCApIHtcblxuXHRcdFx0XHR0YXJnZXQuc3RhcnQuY29weSggcG9pbnQgKTtcblx0XHRcdFx0dGFyZ2V0LmVuZC5jb3B5KCBwb2ludCApO1xuXG5cdFx0XHR9XG5cblx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdH1cblxuXHRmdW5jdGlvbiBpbnRlcnNlY3RTZWdtZW50UG9pbnQoIHNlZ21lbnRUcmksIHBvaW50VHJpLCB0YXJnZXQgKSB7XG5cblx0XHRjb25zdCBzZWdtZW50ID0gc2VnbWVudFRyaS5kZWdlbmVyYXRlU2VnbWVudDtcblx0XHRjb25zdCBwb2ludCA9IHBvaW50VHJpLmE7XG5cblx0XHRzZWdtZW50LmNsb3Nlc3RQb2ludFRvUG9pbnQoIHBvaW50LCB0cnVlLCB0bXBWZWMgKTtcblxuXHRcdGlmICggcG9pbnQuZGlzdGFuY2VUb1NxdWFyZWQoIHRtcFZlYyApIDwgWkVST19FUFNJTE9OX1NRUiApIHtcblxuXHRcdFx0aWYgKCB0YXJnZXQgKSB7XG5cblx0XHRcdFx0dGFyZ2V0LnN0YXJ0LmNvcHkoIHBvaW50ICk7XG5cdFx0XHRcdHRhcmdldC5lbmQuY29weSggcG9pbnQgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdH1cblxuXHR9XG5cblx0ZnVuY3Rpb24gaGFuZGxlRGVnZW5lcmF0ZUNhc2VzKCBzZWxmLCBvdGhlciwgdGFyZ2V0LCBzdXBwcmVzc0xvZyApIHtcblxuXHRcdGlmICggc2VsZi5pc0RlZ2VuZXJhdGVJbnRvU2VnbWVudCApIHtcblxuXHRcdFx0aWYgKCBvdGhlci5pc0RlZ2VuZXJhdGVJbnRvU2VnbWVudCApIHtcblxuXHRcdFx0XHQvLyBUT0RPOiByZXBsYWNlIHdpdGggTGluZS5kaXN0YW5jZVNxVG9MaW5lMyBhZnRlciByMTc5XG5cdFx0XHRcdGNvbnN0IHNlZ21lbnQxID0gc2VsZi5kZWdlbmVyYXRlU2VnbWVudDtcblx0XHRcdFx0Y29uc3Qgc2VnbWVudDIgPSBvdGhlci5kZWdlbmVyYXRlU2VnbWVudDtcblx0XHRcdFx0Y29uc3QgZGVsdGExID0gZGlyMTtcblx0XHRcdFx0Y29uc3QgZGVsdGEyID0gZGlyMjtcblx0XHRcdFx0c2VnbWVudDEuZGVsdGEoIGRlbHRhMSApO1xuXHRcdFx0XHRzZWdtZW50Mi5kZWx0YSggZGVsdGEyICk7XG5cdFx0XHRcdGNvbnN0IHN0YXJ0RGVsdGEgPSB0bXBWZWMuc3ViVmVjdG9ycyggc2VnbWVudDIuc3RhcnQsIHNlZ21lbnQxLnN0YXJ0ICk7XG5cblx0XHRcdFx0Y29uc3QgZGVub20gPSBkZWx0YTEueCAqIGRlbHRhMi55IC0gZGVsdGExLnkgKiBkZWx0YTIueDtcblx0XHRcdFx0aWYgKCBpc05lYXJaZXJvKCBkZW5vbSApICkge1xuXG5cdFx0XHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHRjb25zdCB0ID0gKCBzdGFydERlbHRhLnggKiBkZWx0YTIueSAtIHN0YXJ0RGVsdGEueSAqIGRlbHRhMi54ICkgLyBkZW5vbTtcblx0XHRcdFx0Y29uc3QgdSA9IC0gKCBkZWx0YTEueCAqIHN0YXJ0RGVsdGEueSAtIGRlbHRhMS55ICogc3RhcnREZWx0YS54ICkgLyBkZW5vbTtcblxuXHRcdFx0XHRpZiAoIHQgPCAwIHx8IHQgPiAxIHx8IHUgPCAwIHx8IHUgPiAxICkge1xuXG5cdFx0XHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHRjb25zdCB6MSA9IHNlZ21lbnQxLnN0YXJ0LnogKyBkZWx0YTEueiAqIHQ7XG5cdFx0XHRcdGNvbnN0IHoyID0gc2VnbWVudDIuc3RhcnQueiArIGRlbHRhMi56ICogdTtcblxuXHRcdFx0XHRpZiAoIGlzTmVhclplcm8oIHoxIC0gejIgKSApIHtcblxuXHRcdFx0XHRcdGlmICggdGFyZ2V0ICkge1xuXG5cdFx0XHRcdFx0XHR0YXJnZXQuc3RhcnQuY29weSggc2VnbWVudDEuc3RhcnQgKS5hZGRTY2FsZWRWZWN0b3IoIGRlbHRhMSwgdCApO1xuXHRcdFx0XHRcdFx0dGFyZ2V0LmVuZC5jb3B5KCBzZWdtZW50MS5zdGFydCApLmFkZFNjYWxlZFZlY3RvciggZGVsdGExLCB0ICk7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0fSBlbHNlIGlmICggb3RoZXIuaXNEZWdlbmVyYXRlSW50b1BvaW50ICkge1xuXG5cdFx0XHRcdHJldHVybiBpbnRlcnNlY3RTZWdtZW50UG9pbnQoIHNlbGYsIG90aGVyLCB0YXJnZXQgKTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRyZXR1cm4gaW50ZXJzZWN0VHJpYW5nbGVTZWdtZW50KCBvdGhlciwgc2VsZiwgdGFyZ2V0LCBzdXBwcmVzc0xvZyApO1xuXG5cdFx0XHR9XG5cblx0XHR9IGVsc2UgaWYgKCBzZWxmLmlzRGVnZW5lcmF0ZUludG9Qb2ludCApIHtcblxuXHRcdFx0aWYgKCBvdGhlci5pc0RlZ2VuZXJhdGVJbnRvUG9pbnQgKSB7XG5cblx0XHRcdFx0aWYgKCBvdGhlci5hLmRpc3RhbmNlVG9TcXVhcmVkKCBzZWxmLmEgKSA8IFpFUk9fRVBTSUxPTl9TUVIgKSB7XG5cblx0XHRcdFx0XHRpZiAoIHRhcmdldCApIHtcblxuXHRcdFx0XHRcdFx0dGFyZ2V0LnN0YXJ0LmNvcHkoIHNlbGYuYSApO1xuXHRcdFx0XHRcdFx0dGFyZ2V0LmVuZC5jb3B5KCBzZWxmLmEgKTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9IGVsc2UgaWYgKCBvdGhlci5pc0RlZ2VuZXJhdGVJbnRvU2VnbWVudCApIHtcblxuXHRcdFx0XHRyZXR1cm4gaW50ZXJzZWN0U2VnbWVudFBvaW50KCBvdGhlciwgc2VsZiwgdGFyZ2V0ICk7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0cmV0dXJuIGludGVyc2VjdFRyaWFuZ2xlUG9pbnQoIG90aGVyLCBzZWxmLCB0YXJnZXQgKTtcblxuXHRcdFx0fVxuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0aWYgKCBvdGhlci5pc0RlZ2VuZXJhdGVJbnRvUG9pbnQgKSB7XG5cblx0XHRcdFx0cmV0dXJuIGludGVyc2VjdFRyaWFuZ2xlUG9pbnQoIHNlbGYsIG90aGVyLCB0YXJnZXQgKTtcblxuXHRcdFx0fSBlbHNlIGlmICggb3RoZXIuaXNEZWdlbmVyYXRlSW50b1NlZ21lbnQgKSB7XG5cblx0XHRcdFx0cmV0dXJuIGludGVyc2VjdFRyaWFuZ2xlU2VnbWVudCggc2VsZiwgb3RoZXIsIHRhcmdldCwgc3VwcHJlc3NMb2cgKTtcblxuXHRcdFx0fSAvKiBlbHNlIHRoaXMgaXMgYSBnZW5lcmFsIHRyaWFuZ2xlLXRyYWluZ2xlIGNhc2UsIHNvIHJldHVybiB1bmRlZmluZWQgKi9cblxuXHRcdH1cblxuXHR9XG5cblx0LyogVE9ETzogSWYgdGhlIHRyaWFuZ2xlcyBhcmUgY29wbGFuYXIgYW5kIGludGVyc2VjdGluZyB0aGUgdGFyZ2V0IGlzIG5vbnNlbnNpY2FsLiBJdCBzaG91bGQgYXQgbGVhc3Rcblx0ICogYmUgYSBsaW5lIGNvbnRhaW5lZCBieSBib3RoIHRyaWFuZ2xlcyBpZiBub3QgYSBkaWZmZXJlbnQgc3BlY2lhbCBjYXNlIHNvbWVob3cgcmVwcmVzZW50ZWQgaW4gdGhlIHJldHVybiByZXN1bHQuXG5cdCAqXG5cdCAqIEdlbmVyYWwgdHJpYW5nbGUgaW50ZXJzZWN0aW9uIGNvZGUgaXMgYmFzZWQgb24gTW9sbGVyJ3MgYWxnb3JpdGhtIGZyb20gaGVyZTogaHR0cHM6Ly93ZWIuc3RhbmZvcmQuZWR1L2NsYXNzL2NzMjc3L3Jlc291cmNlcy9wYXBlcnMvTW9sbGVyMTk5N2IucGRmXG5cdCAqIFJlZmVyZW5jZSBpbXBsZW1lbnRhdGlvbiBmcm9tIGhlcmU6IGh0dHBzOi8vZ2l0aHViLmNvbS9lcmljaDY2Ni9qZ3QtY29kZS9ibG9iL21hc3Rlci9Wb2x1bWVfMDgvTnVtYmVyXzEvU2hlbjIwMDMvdHJpX3RyaV90ZXN0L2luY2x1ZGUvTW9sbGVyOTcuYyNMNTcwXG5cdCAqIEFsbCBkZWdlbmVyYWNpZXMgYXJlIGhhbmRsZWQgYmVmb3JlIHRoZSBnZW5lcmFsIGFsZ29yaXRobS5cblx0ICogQ29wbGFuYXIgY2hlY2sgaXMgZGlmZmVyZW50IGZyb20gTW9sbGVyJ3MgYW5kIGJhc2VkIG9uIFNBVCB0ZXN0cy5cblx0ICovXG5cdHJldHVybiBmdW5jdGlvbiBpbnRlcnNlY3RzVHJpYW5nbGUoIG90aGVyLCB0YXJnZXQgPSBudWxsLCBzdXBwcmVzc0xvZyA9IGZhbHNlICkge1xuXG5cdFx0aWYgKCB0aGlzLm5lZWRzVXBkYXRlICkge1xuXG5cdFx0XHR0aGlzLnVwZGF0ZSgpO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCAhIG90aGVyLmlzRXh0ZW5kZWRUcmlhbmdsZSApIHtcblxuXHRcdFx0c2FUcmkyLmNvcHkoIG90aGVyICk7XG5cdFx0XHRzYVRyaTIudXBkYXRlKCk7XG5cdFx0XHRvdGhlciA9IHNhVHJpMjtcblxuXHRcdH0gZWxzZSBpZiAoIG90aGVyLm5lZWRzVXBkYXRlICkge1xuXG5cdFx0XHRvdGhlci51cGRhdGUoKTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IHJlcyA9IGhhbmRsZURlZ2VuZXJhdGVDYXNlcyggdGhpcywgb3RoZXIsIHRhcmdldCwgc3VwcHJlc3NMb2cgKTtcblx0XHRpZiAoIHJlcyAhPT0gdW5kZWZpbmVkICkge1xuXG5cdFx0XHRyZXR1cm4gcmVzO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgcGxhbmUxID0gdGhpcy5wbGFuZTtcblx0XHRjb25zdCBwbGFuZTIgPSBvdGhlci5wbGFuZTtcblxuXHRcdGxldCBhMURpc3QgPSBwbGFuZTIuZGlzdGFuY2VUb1BvaW50KCB0aGlzLmEgKTtcblx0XHRsZXQgYjFEaXN0ID0gcGxhbmUyLmRpc3RhbmNlVG9Qb2ludCggdGhpcy5iICk7XG5cdFx0bGV0IGMxRGlzdCA9IHBsYW5lMi5kaXN0YW5jZVRvUG9pbnQoIHRoaXMuYyApO1xuXG5cdFx0aWYgKCBpc05lYXJaZXJvKCBhMURpc3QgKSApXG5cdFx0XHRhMURpc3QgPSAwO1xuXG5cdFx0aWYgKCBpc05lYXJaZXJvKCBiMURpc3QgKSApXG5cdFx0XHRiMURpc3QgPSAwO1xuXG5cdFx0aWYgKCBpc05lYXJaZXJvKCBjMURpc3QgKSApXG5cdFx0XHRjMURpc3QgPSAwO1xuXG5cdFx0Y29uc3QgYTFiMURpc3QgPSBhMURpc3QgKiBiMURpc3Q7XG5cdFx0Y29uc3QgYTFjMURpc3QgPSBhMURpc3QgKiBjMURpc3Q7XG5cdFx0aWYgKCBhMWIxRGlzdCA+IDAgJiYgYTFjMURpc3QgPiAwICkge1xuXG5cdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHR9XG5cblx0XHRsZXQgYTJEaXN0ID0gcGxhbmUxLmRpc3RhbmNlVG9Qb2ludCggb3RoZXIuYSApO1xuXHRcdGxldCBiMkRpc3QgPSBwbGFuZTEuZGlzdGFuY2VUb1BvaW50KCBvdGhlci5iICk7XG5cdFx0bGV0IGMyRGlzdCA9IHBsYW5lMS5kaXN0YW5jZVRvUG9pbnQoIG90aGVyLmMgKTtcblxuXHRcdGlmICggaXNOZWFyWmVybyggYTJEaXN0ICkgKVxuXHRcdFx0YTJEaXN0ID0gMDtcblxuXHRcdGlmICggaXNOZWFyWmVybyggYjJEaXN0ICkgKVxuXHRcdFx0YjJEaXN0ID0gMDtcblxuXHRcdGlmICggaXNOZWFyWmVybyggYzJEaXN0ICkgKVxuXHRcdFx0YzJEaXN0ID0gMDtcblxuXHRcdGNvbnN0IGEyYjJEaXN0ID0gYTJEaXN0ICogYjJEaXN0O1xuXHRcdGNvbnN0IGEyYzJEaXN0ID0gYTJEaXN0ICogYzJEaXN0O1xuXHRcdGlmICggYTJiMkRpc3QgPiAwICYmIGEyYzJEaXN0ID4gMCApIHtcblxuXHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdFx0ZGlyMS5jb3B5KCBwbGFuZTEubm9ybWFsICk7XG5cdFx0ZGlyMi5jb3B5KCBwbGFuZTIubm9ybWFsICk7XG5cdFx0Y29uc3QgaW50ZXJzZWN0aW9uTGluZSA9IGRpcjEuY3Jvc3MoIGRpcjIgKTtcblxuXHRcdGxldCBjb21wb25lbnRJbmRleCA9IDA7XG5cdFx0bGV0IG1heENvbXBvbmVudCA9IE1hdGguYWJzKCBpbnRlcnNlY3Rpb25MaW5lLnggKTtcblx0XHRjb25zdCBjb21wMSA9IE1hdGguYWJzKCBpbnRlcnNlY3Rpb25MaW5lLnkgKTtcblx0XHRpZiAoIGNvbXAxID4gbWF4Q29tcG9uZW50ICkge1xuXG5cdFx0XHRtYXhDb21wb25lbnQgPSBjb21wMTtcblx0XHRcdGNvbXBvbmVudEluZGV4ID0gMTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IGNvbXAyID0gTWF0aC5hYnMoIGludGVyc2VjdGlvbkxpbmUueiApO1xuXHRcdGlmICggY29tcDIgPiBtYXhDb21wb25lbnQgKSB7XG5cblx0XHRcdGNvbXBvbmVudEluZGV4ID0gMjtcblxuXHRcdH1cblxuXHRcdGNvbnN0IGtleSA9IGNvbXBvbmVudEtleXNbIGNvbXBvbmVudEluZGV4IF07XG5cdFx0Y29uc3QgYTFQcm9qID0gdGhpcy5hWyBrZXkgXTtcblx0XHRjb25zdCBiMVByb2ogPSB0aGlzLmJbIGtleSBdO1xuXHRcdGNvbnN0IGMxUHJvaiA9IHRoaXMuY1sga2V5IF07XG5cblx0XHRjb25zdCBhMlByb2ogPSBvdGhlci5hWyBrZXkgXTtcblx0XHRjb25zdCBiMlByb2ogPSBvdGhlci5iWyBrZXkgXTtcblx0XHRjb25zdCBjMlByb2ogPSBvdGhlci5jWyBrZXkgXTtcblxuXHRcdGlmICggZmluZEludGVyc2VjdGlvbkxpbmVCb3VuZHMoIHRoaXMsIGExUHJvaiwgYjFQcm9qLCBjMVByb2osIGExYjFEaXN0LCBhMWMxRGlzdCwgYTFEaXN0LCBiMURpc3QsIGMxRGlzdCwgYm91bmRzMSwgZWRnZTEgKSApIHtcblxuXHRcdFx0cmV0dXJuIGNvcGxhbmFySW50ZXJzZWN0c1RyaWFuZ2xlKCB0aGlzLCBvdGhlciwgdGFyZ2V0LCBzdXBwcmVzc0xvZyApO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCBmaW5kSW50ZXJzZWN0aW9uTGluZUJvdW5kcyggb3RoZXIsIGEyUHJvaiwgYjJQcm9qLCBjMlByb2osIGEyYjJEaXN0LCBhMmMyRGlzdCwgYTJEaXN0LCBiMkRpc3QsIGMyRGlzdCwgYm91bmRzMiwgZWRnZTIgKSApIHtcblxuXHRcdFx0cmV0dXJuIGNvcGxhbmFySW50ZXJzZWN0c1RyaWFuZ2xlKCB0aGlzLCBvdGhlciwgdGFyZ2V0LCBzdXBwcmVzc0xvZyApO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCBib3VuZHMxLnkgPCBib3VuZHMxLnggKSB7XG5cblx0XHRcdGNvbnN0IHRtcCA9IGJvdW5kczEueTtcblx0XHRcdGJvdW5kczEueSA9IGJvdW5kczEueDtcblx0XHRcdGJvdW5kczEueCA9IHRtcDtcblxuXHRcdFx0dGVtcFBvaW50LmNvcHkoIGVkZ2UxLnN0YXJ0ICk7XG5cdFx0XHRlZGdlMS5zdGFydC5jb3B5KCBlZGdlMS5lbmQgKTtcblx0XHRcdGVkZ2UxLmVuZC5jb3B5KCB0ZW1wUG9pbnQgKTtcblxuXHRcdH1cblxuXHRcdGlmICggYm91bmRzMi55IDwgYm91bmRzMi54ICkge1xuXG5cdFx0XHRjb25zdCB0bXAgPSBib3VuZHMyLnk7XG5cdFx0XHRib3VuZHMyLnkgPSBib3VuZHMyLng7XG5cdFx0XHRib3VuZHMyLnggPSB0bXA7XG5cblx0XHRcdHRlbXBQb2ludC5jb3B5KCBlZGdlMi5zdGFydCApO1xuXHRcdFx0ZWRnZTIuc3RhcnQuY29weSggZWRnZTIuZW5kICk7XG5cdFx0XHRlZGdlMi5lbmQuY29weSggdGVtcFBvaW50ICk7XG5cblx0XHR9XG5cblx0XHRpZiAoIGJvdW5kczEueSA8IGJvdW5kczIueCB8fCBib3VuZHMyLnkgPCBib3VuZHMxLnggKSB7XG5cblx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdH1cblxuXHRcdGlmICggdGFyZ2V0ICkge1xuXG5cdFx0XHRpZiAoIGJvdW5kczIueCA+IGJvdW5kczEueCApIHtcblxuXHRcdFx0XHR0YXJnZXQuc3RhcnQuY29weSggZWRnZTIuc3RhcnQgKTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHR0YXJnZXQuc3RhcnQuY29weSggZWRnZTEuc3RhcnQgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRpZiAoIGJvdW5kczIueSA8IGJvdW5kczEueSApIHtcblxuXHRcdFx0XHR0YXJnZXQuZW5kLmNvcHkoIGVkZ2UyLmVuZCApO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdHRhcmdldC5lbmQuY29weSggZWRnZTEuZW5kICk7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdHJldHVybiB0cnVlO1xuXG5cdH07XG5cbn0gKSgpO1xuXG5cbi8qKlxuICogUmV0dXJucyB0aGUgZGlzdGFuY2UgdG8gdGhlIHByb3ZpZGVkIHBvaW50LlxuICogQGZ1bmN0aW9uXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IHBvaW50XG4gKiBAcmV0dXJucyB7bnVtYmVyfVxuICovXG5FeHRlbmRlZFRyaWFuZ2xlLnByb3RvdHlwZS5kaXN0YW5jZVRvUG9pbnQgPSAoIGZ1bmN0aW9uICgpIHtcblxuXHRjb25zdCB0YXJnZXQgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0cmV0dXJuIGZ1bmN0aW9uIGRpc3RhbmNlVG9Qb2ludCggcG9pbnQgKSB7XG5cblx0XHR0aGlzLmNsb3Nlc3RQb2ludFRvUG9pbnQoIHBvaW50LCB0YXJnZXQgKTtcblx0XHRyZXR1cm4gcG9pbnQuZGlzdGFuY2VUbyggdGFyZ2V0ICk7XG5cblx0fTtcblxufSApKCk7XG5cblxuLyoqXG4gKiBSZXR1cm5zIHRoZSBkaXN0YW5jZSB0byB0aGUgcHJvdmlkZWQgdHJpYW5nbGUuXG4gKiBAZnVuY3Rpb25cbiAqIEBwYXJhbSB7VHJpYW5nbGV9IG90aGVyXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IFt0YXJnZXQxXVxuICogQHBhcmFtIHtWZWN0b3IzfSBbdGFyZ2V0Ml1cbiAqIEByZXR1cm5zIHtudW1iZXJ9XG4gKi9cbkV4dGVuZGVkVHJpYW5nbGUucHJvdG90eXBlLmRpc3RhbmNlVG9UcmlhbmdsZSA9ICggZnVuY3Rpb24gKCkge1xuXG5cdGNvbnN0IHBvaW50ID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IHBvaW50MiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBjb3JuZXJGaWVsZHMgPSBbICdhJywgJ2InLCAnYycgXTtcblx0Y29uc3QgbGluZTEgPSAvKiBAX19QVVJFX18gKi8gbmV3IExpbmUzKCk7XG5cdGNvbnN0IGxpbmUyID0gLyogQF9fUFVSRV9fICovIG5ldyBMaW5lMygpO1xuXG5cdHJldHVybiBmdW5jdGlvbiBkaXN0YW5jZVRvVHJpYW5nbGUoIG90aGVyLCB0YXJnZXQxID0gbnVsbCwgdGFyZ2V0MiA9IG51bGwgKSB7XG5cblx0XHRjb25zdCBsaW5lVGFyZ2V0ID0gdGFyZ2V0MSB8fCB0YXJnZXQyID8gbGluZTEgOiBudWxsO1xuXHRcdC8vIGBpbnRlcnNlY3RzVHJpYW5nbGVgIHJldHVybnMgYSB6ZXJvLWxlbmd0aCBzZWdtZW50IGZvciBjb3BsYW5hclxuXHRcdC8vIGludGVyc2VjdGluZyB0cmlhbmdsZXMsIHdoaWNoIGlzIGZpbmUgZm9yIG91ciBwdXJwb3NlcyBoZXJlLiBXZVxuXHRcdC8vIGRvbid0IG5lZWQgdGhlIHNlZ21lbnQgaXRzZWxmIGluIHRoaXMgZnVuY3Rpb24uIFNvIHdlIGNhbiBzdXBwcmVzc1xuXHRcdC8vIHRoZSB3YXJuaW5nIGFib3V0IGNvcGxhbmFyIHRyaWFuZ2xlcy5cblx0XHRpZiAoIHRoaXMuaW50ZXJzZWN0c1RyaWFuZ2xlKCBvdGhlciwgbGluZVRhcmdldCwgdHJ1ZSApICkge1xuXG5cdFx0XHRpZiAoIHRhcmdldDEgfHwgdGFyZ2V0MiApIHtcblxuXHRcdFx0XHRpZiAoIHRhcmdldDEgKSBsaW5lVGFyZ2V0LmdldENlbnRlciggdGFyZ2V0MSApO1xuXHRcdFx0XHRpZiAoIHRhcmdldDIgKSBsaW5lVGFyZ2V0LmdldENlbnRlciggdGFyZ2V0MiApO1xuXG5cdFx0XHR9XG5cblx0XHRcdHJldHVybiAwO1xuXG5cdFx0fVxuXG5cdFx0bGV0IGNsb3Nlc3REaXN0YW5jZVNxID0gSW5maW5pdHk7XG5cblx0XHQvLyBjaGVjayBhbGwgcG9pbnQgZGlzdGFuY2VzXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0bGV0IGRpc3Q7XG5cdFx0XHRjb25zdCBmaWVsZCA9IGNvcm5lckZpZWxkc1sgaSBdO1xuXHRcdFx0Y29uc3Qgb3RoZXJWZWMgPSBvdGhlclsgZmllbGQgXTtcblx0XHRcdHRoaXMuY2xvc2VzdFBvaW50VG9Qb2ludCggb3RoZXJWZWMsIHBvaW50ICk7XG5cblx0XHRcdGRpc3QgPSBvdGhlclZlYy5kaXN0YW5jZVRvU3F1YXJlZCggcG9pbnQgKTtcblxuXHRcdFx0aWYgKCBkaXN0IDwgY2xvc2VzdERpc3RhbmNlU3EgKSB7XG5cblx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlU3EgPSBkaXN0O1xuXHRcdFx0XHRpZiAoIHRhcmdldDEgKSB0YXJnZXQxLmNvcHkoIHBvaW50ICk7XG5cdFx0XHRcdGlmICggdGFyZ2V0MiApIHRhcmdldDIuY29weSggb3RoZXJWZWMgKTtcblxuXHRcdFx0fVxuXG5cblx0XHRcdGNvbnN0IHRoaXNWZWMgPSB0aGlzWyBmaWVsZCBdO1xuXHRcdFx0b3RoZXIuY2xvc2VzdFBvaW50VG9Qb2ludCggdGhpc1ZlYywgcG9pbnQgKTtcblxuXHRcdFx0ZGlzdCA9IHRoaXNWZWMuZGlzdGFuY2VUb1NxdWFyZWQoIHBvaW50ICk7XG5cblx0XHRcdGlmICggZGlzdCA8IGNsb3Nlc3REaXN0YW5jZVNxICkge1xuXG5cdFx0XHRcdGNsb3Nlc3REaXN0YW5jZVNxID0gZGlzdDtcblx0XHRcdFx0aWYgKCB0YXJnZXQxICkgdGFyZ2V0MS5jb3B5KCB0aGlzVmVjICk7XG5cdFx0XHRcdGlmICggdGFyZ2V0MiApIHRhcmdldDIuY29weSggcG9pbnQgKTtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0Y29uc3QgZjExID0gY29ybmVyRmllbGRzWyBpIF07XG5cdFx0XHRjb25zdCBmMTIgPSBjb3JuZXJGaWVsZHNbICggaSArIDEgKSAlIDMgXTtcblx0XHRcdGxpbmUxLnNldCggdGhpc1sgZjExIF0sIHRoaXNbIGYxMiBdICk7XG5cdFx0XHRmb3IgKCBsZXQgaTIgPSAwOyBpMiA8IDM7IGkyICsrICkge1xuXG5cdFx0XHRcdGNvbnN0IGYyMSA9IGNvcm5lckZpZWxkc1sgaTIgXTtcblx0XHRcdFx0Y29uc3QgZjIyID0gY29ybmVyRmllbGRzWyAoIGkyICsgMSApICUgMyBdO1xuXHRcdFx0XHRsaW5lMi5zZXQoIG90aGVyWyBmMjEgXSwgb3RoZXJbIGYyMiBdICk7XG5cblx0XHRcdFx0Y2xvc2VzdFBvaW50c1NlZ21lbnRUb1NlZ21lbnQoIGxpbmUxLCBsaW5lMiwgcG9pbnQsIHBvaW50MiApO1xuXG5cdFx0XHRcdGNvbnN0IGRpc3QgPSBwb2ludC5kaXN0YW5jZVRvU3F1YXJlZCggcG9pbnQyICk7XG5cdFx0XHRcdGlmICggZGlzdCA8IGNsb3Nlc3REaXN0YW5jZVNxICkge1xuXG5cdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlU3EgPSBkaXN0O1xuXHRcdFx0XHRcdGlmICggdGFyZ2V0MSApIHRhcmdldDEuY29weSggcG9pbnQgKTtcblx0XHRcdFx0XHRpZiAoIHRhcmdldDIgKSB0YXJnZXQyLmNvcHkoIHBvaW50MiApO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIE1hdGguc3FydCggY2xvc2VzdERpc3RhbmNlU3EgKTtcblxuXHR9O1xuXG59ICkoKTtcbiIsICJpbXBvcnQgeyBWZWN0b3IzLCBWZWN0b3IyLCBQbGFuZSwgTGluZTMgfSBmcm9tICd0aHJlZSc7XG5cbmV4cG9ydCBjb25zdCBjbG9zZXN0UG9pbnRMaW5lVG9MaW5lID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Ly8gaHR0cHM6Ly9naXRodWIuY29tL2p1ai9NYXRoR2VvTGliL2Jsb2IvbWFzdGVyL3NyYy9HZW9tZXRyeS9MaW5lLmNwcCNMNTZcblx0Y29uc3QgZGlyMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBkaXIyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IHYwMiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRyZXR1cm4gZnVuY3Rpb24gY2xvc2VzdFBvaW50TGluZVRvTGluZSggbDEsIGwyLCByZXN1bHQgKSB7XG5cblx0XHRjb25zdCB2MCA9IGwxLnN0YXJ0O1xuXHRcdGNvbnN0IHYxMCA9IGRpcjE7XG5cdFx0Y29uc3QgdjIgPSBsMi5zdGFydDtcblx0XHRjb25zdCB2MzIgPSBkaXIyO1xuXG5cdFx0djAyLnN1YlZlY3RvcnMoIHYwLCB2MiApO1xuXHRcdGRpcjEuc3ViVmVjdG9ycyggbDEuZW5kLCBsMS5zdGFydCApO1xuXHRcdGRpcjIuc3ViVmVjdG9ycyggbDIuZW5kLCBsMi5zdGFydCApO1xuXG5cdFx0Ly8gZmxvYXQgZDAyMzIgPSB2MDIuRG90KHYzMik7XG5cdFx0Y29uc3QgZDAyMzIgPSB2MDIuZG90KCB2MzIgKTtcblxuXHRcdC8vIGZsb2F0IGQzMjEwID0gdjMyLkRvdCh2MTApO1xuXHRcdGNvbnN0IGQzMjEwID0gdjMyLmRvdCggdjEwICk7XG5cblx0XHQvLyBmbG9hdCBkMzIzMiA9IHYzMi5Eb3QodjMyKTtcblx0XHRjb25zdCBkMzIzMiA9IHYzMi5kb3QoIHYzMiApO1xuXG5cdFx0Ly8gZmxvYXQgZDAyMTAgPSB2MDIuRG90KHYxMCk7XG5cdFx0Y29uc3QgZDAyMTAgPSB2MDIuZG90KCB2MTAgKTtcblxuXHRcdC8vIGZsb2F0IGQxMDEwID0gdjEwLkRvdCh2MTApO1xuXHRcdGNvbnN0IGQxMDEwID0gdjEwLmRvdCggdjEwICk7XG5cblx0XHQvLyBmbG9hdCBkZW5vbSA9IGQxMDEwKmQzMjMyIC0gZDMyMTAqZDMyMTA7XG5cdFx0Y29uc3QgZGVub20gPSBkMTAxMCAqIGQzMjMyIC0gZDMyMTAgKiBkMzIxMDtcblxuXHRcdGxldCBkLCBkMjtcblx0XHRpZiAoIGRlbm9tICE9PSAwICkge1xuXG5cdFx0XHRkID0gKCBkMDIzMiAqIGQzMjEwIC0gZDAyMTAgKiBkMzIzMiApIC8gZGVub207XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRkID0gMDtcblxuXHRcdH1cblxuXHRcdGQyID0gKCBkMDIzMiArIGQgKiBkMzIxMCApIC8gZDMyMzI7XG5cblx0XHRyZXN1bHQueCA9IGQ7XG5cdFx0cmVzdWx0LnkgPSBkMjtcblxuXHR9O1xuXG59ICkoKTtcblxuZXhwb3J0IGNvbnN0IGNsb3Nlc3RQb2ludHNTZWdtZW50VG9TZWdtZW50ID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Ly8gaHR0cHM6Ly9naXRodWIuY29tL2p1ai9NYXRoR2VvTGliL2Jsb2IvbWFzdGVyL3NyYy9HZW9tZXRyeS9MaW5lU2VnbWVudC5jcHAjTDE4N1xuXHRjb25zdCBwYXJhbVJlc3VsdCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMigpO1xuXHRjb25zdCB0ZW1wMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCB0ZW1wMiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRyZXR1cm4gZnVuY3Rpb24gY2xvc2VzdFBvaW50c1NlZ21lbnRUb1NlZ21lbnQoIGwxLCBsMiwgdGFyZ2V0MSwgdGFyZ2V0MiApIHtcblxuXHRcdGNsb3Nlc3RQb2ludExpbmVUb0xpbmUoIGwxLCBsMiwgcGFyYW1SZXN1bHQgKTtcblxuXHRcdGxldCBkID0gcGFyYW1SZXN1bHQueDtcblx0XHRsZXQgZDIgPSBwYXJhbVJlc3VsdC55O1xuXHRcdGlmICggZCA+PSAwICYmIGQgPD0gMSAmJiBkMiA+PSAwICYmIGQyIDw9IDEgKSB7XG5cblx0XHRcdGwxLmF0KCBkLCB0YXJnZXQxICk7XG5cdFx0XHRsMi5hdCggZDIsIHRhcmdldDIgKTtcblxuXHRcdFx0cmV0dXJuO1xuXG5cdFx0fSBlbHNlIGlmICggZCA+PSAwICYmIGQgPD0gMSApIHtcblxuXHRcdFx0Ly8gT25seSBkMiBpcyBvdXQgb2YgYm91bmRzLlxuXHRcdFx0aWYgKCBkMiA8IDAgKSB7XG5cblx0XHRcdFx0bDIuYXQoIDAsIHRhcmdldDIgKTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRsMi5hdCggMSwgdGFyZ2V0MiApO1xuXG5cdFx0XHR9XG5cblx0XHRcdGwxLmNsb3Nlc3RQb2ludFRvUG9pbnQoIHRhcmdldDIsIHRydWUsIHRhcmdldDEgKTtcblx0XHRcdHJldHVybjtcblxuXHRcdH0gZWxzZSBpZiAoIGQyID49IDAgJiYgZDIgPD0gMSApIHtcblxuXHRcdFx0Ly8gT25seSBkIGlzIG91dCBvZiBib3VuZHMuXG5cdFx0XHRpZiAoIGQgPCAwICkge1xuXG5cdFx0XHRcdGwxLmF0KCAwLCB0YXJnZXQxICk7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0bDEuYXQoIDEsIHRhcmdldDEgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRsMi5jbG9zZXN0UG9pbnRUb1BvaW50KCB0YXJnZXQxLCB0cnVlLCB0YXJnZXQyICk7XG5cdFx0XHRyZXR1cm47XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHQvLyBCb3RoIHUgYW5kIHUyIGFyZSBvdXQgb2YgYm91bmRzLlxuXHRcdFx0bGV0IHA7XG5cdFx0XHRpZiAoIGQgPCAwICkge1xuXG5cdFx0XHRcdHAgPSBsMS5zdGFydDtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRwID0gbDEuZW5kO1xuXG5cdFx0XHR9XG5cblx0XHRcdGxldCBwMjtcblx0XHRcdGlmICggZDIgPCAwICkge1xuXG5cdFx0XHRcdHAyID0gbDIuc3RhcnQ7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0cDIgPSBsMi5lbmQ7XG5cblx0XHRcdH1cblxuXHRcdFx0Y29uc3QgY2xvc2VzdFBvaW50ID0gdGVtcDE7XG5cdFx0XHRjb25zdCBjbG9zZXN0UG9pbnQyID0gdGVtcDI7XG5cdFx0XHRsMS5jbG9zZXN0UG9pbnRUb1BvaW50KCBwMiwgdHJ1ZSwgdGVtcDEgKTtcblx0XHRcdGwyLmNsb3Nlc3RQb2ludFRvUG9pbnQoIHAsIHRydWUsIHRlbXAyICk7XG5cblx0XHRcdGlmICggY2xvc2VzdFBvaW50LmRpc3RhbmNlVG9TcXVhcmVkKCBwMiApIDw9IGNsb3Nlc3RQb2ludDIuZGlzdGFuY2VUb1NxdWFyZWQoIHAgKSApIHtcblxuXHRcdFx0XHR0YXJnZXQxLmNvcHkoIGNsb3Nlc3RQb2ludCApO1xuXHRcdFx0XHR0YXJnZXQyLmNvcHkoIHAyICk7XG5cdFx0XHRcdHJldHVybjtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHR0YXJnZXQxLmNvcHkoIHAgKTtcblx0XHRcdFx0dGFyZ2V0Mi5jb3B5KCBjbG9zZXN0UG9pbnQyICk7XG5cdFx0XHRcdHJldHVybjtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdH07XG5cbn0gKSgpO1xuXG5cbmV4cG9ydCBjb25zdCBzcGhlcmVJbnRlcnNlY3RUcmlhbmdsZSA9ICggZnVuY3Rpb24gKCkge1xuXG5cdC8vIGh0dHBzOi8vc3RhY2tvdmVyZmxvdy5jb20vcXVlc3Rpb25zLzM0MDQzOTU1L2RldGVjdC1jb2xsaXNpb24tYmV0d2Vlbi1zcGhlcmUtYW5kLXRyaWFuZ2xlLWluLXRocmVlLWpzXG5cdGNvbnN0IGNsb3Nlc3RQb2ludFRlbXAgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0Y29uc3QgcHJvamVjdGVkUG9pbnRUZW1wID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IHBsYW5lVGVtcCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgUGxhbmUoKTtcblx0Y29uc3QgbGluZVRlbXAgPSAvKiBAX19QVVJFX18gKi8gbmV3IExpbmUzKCk7XG5cdHJldHVybiBmdW5jdGlvbiBzcGhlcmVJbnRlcnNlY3RUcmlhbmdsZSggc3BoZXJlLCB0cmlhbmdsZSApIHtcblxuXHRcdGNvbnN0IHsgcmFkaXVzLCBjZW50ZXIgfSA9IHNwaGVyZTtcblx0XHRjb25zdCB7IGEsIGIsIGMgfSA9IHRyaWFuZ2xlO1xuXG5cdFx0Ly8gcGhhc2UgMVxuXHRcdGxpbmVUZW1wLnN0YXJ0ID0gYTtcblx0XHRsaW5lVGVtcC5lbmQgPSBiO1xuXHRcdGNvbnN0IGNsb3Nlc3RQb2ludDEgPSBsaW5lVGVtcC5jbG9zZXN0UG9pbnRUb1BvaW50KCBjZW50ZXIsIHRydWUsIGNsb3Nlc3RQb2ludFRlbXAgKTtcblx0XHRpZiAoIGNsb3Nlc3RQb2ludDEuZGlzdGFuY2VUbyggY2VudGVyICkgPD0gcmFkaXVzICkgcmV0dXJuIHRydWU7XG5cblx0XHRsaW5lVGVtcC5zdGFydCA9IGE7XG5cdFx0bGluZVRlbXAuZW5kID0gYztcblx0XHRjb25zdCBjbG9zZXN0UG9pbnQyID0gbGluZVRlbXAuY2xvc2VzdFBvaW50VG9Qb2ludCggY2VudGVyLCB0cnVlLCBjbG9zZXN0UG9pbnRUZW1wICk7XG5cdFx0aWYgKCBjbG9zZXN0UG9pbnQyLmRpc3RhbmNlVG8oIGNlbnRlciApIDw9IHJhZGl1cyApIHJldHVybiB0cnVlO1xuXG5cdFx0bGluZVRlbXAuc3RhcnQgPSBiO1xuXHRcdGxpbmVUZW1wLmVuZCA9IGM7XG5cdFx0Y29uc3QgY2xvc2VzdFBvaW50MyA9IGxpbmVUZW1wLmNsb3Nlc3RQb2ludFRvUG9pbnQoIGNlbnRlciwgdHJ1ZSwgY2xvc2VzdFBvaW50VGVtcCApO1xuXHRcdGlmICggY2xvc2VzdFBvaW50My5kaXN0YW5jZVRvKCBjZW50ZXIgKSA8PSByYWRpdXMgKSByZXR1cm4gdHJ1ZTtcblxuXHRcdC8vIHBoYXNlIDJcblx0XHRjb25zdCBwbGFuZSA9IHRyaWFuZ2xlLmdldFBsYW5lKCBwbGFuZVRlbXAgKTtcblx0XHRjb25zdCBkcCA9IE1hdGguYWJzKCBwbGFuZS5kaXN0YW5jZVRvUG9pbnQoIGNlbnRlciApICk7XG5cdFx0aWYgKCBkcCA8PSByYWRpdXMgKSB7XG5cblx0XHRcdGNvbnN0IHBwID0gcGxhbmUucHJvamVjdFBvaW50KCBjZW50ZXIsIHByb2plY3RlZFBvaW50VGVtcCApO1xuXHRcdFx0Y29uc3QgY3AgPSB0cmlhbmdsZS5jb250YWluc1BvaW50KCBwcCApO1xuXHRcdFx0aWYgKCBjcCApIHJldHVybiB0cnVlO1xuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIGZhbHNlO1xuXG5cdH07XG5cbn0gKSgpO1xuIiwgImltcG9ydCB7IEV4dGVuZGVkVHJpYW5nbGUgfSBmcm9tICcuLi9tYXRoL0V4dGVuZGVkVHJpYW5nbGUuanMnO1xuaW1wb3J0IHsgUHJpbWl0aXZlUG9vbCB9IGZyb20gJy4vUHJpbWl0aXZlUG9vbC5qcyc7XG5cbmNsYXNzIEV4dGVuZGVkVHJpYW5nbGVQb29sQmFzZSBleHRlbmRzIFByaW1pdGl2ZVBvb2wge1xuXG5cdGNvbnN0cnVjdG9yKCkge1xuXG5cdFx0c3VwZXIoICgpID0+IG5ldyBFeHRlbmRlZFRyaWFuZ2xlKCkgKTtcblxuXHR9XG5cbn1cblxuZXhwb3J0IGNvbnN0IEV4dGVuZGVkVHJpYW5nbGVQb29sID0gLyogQF9fUFVSRV9fICovIG5ldyBFeHRlbmRlZFRyaWFuZ2xlUG9vbEJhc2UoKTtcbiIsICJpbXBvcnQgeyBWZWN0b3IzIH0gZnJvbSAndGhyZWUnO1xuXG5jb25zdCB0ZW1wID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCB0ZW1wMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXG5leHBvcnQgZnVuY3Rpb24gY2xvc2VzdFBvaW50VG9Qb2ludChcblx0YnZoLFxuXHRwb2ludCxcblx0dGFyZ2V0ID0geyB9LFxuXHRtaW5UaHJlc2hvbGQgPSAwLFxuXHRtYXhUaHJlc2hvbGQgPSBJbmZpbml0eSxcbikge1xuXG5cdC8vIGVhcmx5IG91dCBpZiB1bmRlciBtaW5UaHJlc2hvbGRcblx0Ly8gc2tpcCBjaGVja2luZyBpZiBvdmVyIG1heFRocmVzaG9sZFxuXHQvLyBzZXQgbWluVGhyZXNob2xkID0gbWF4VGhyZXNob2xkIHRvIHF1aWNrbHkgY2hlY2sgaWYgYSBwb2ludCBpcyB3aXRoaW4gYSB0aHJlc2hvbGRcblx0Ly8gcmV0dXJucyBJbmZpbml0eSBpZiBubyB2YWx1ZSBmb3VuZFxuXHRjb25zdCBtaW5UaHJlc2hvbGRTcSA9IG1pblRocmVzaG9sZCAqIG1pblRocmVzaG9sZDtcblx0Y29uc3QgbWF4VGhyZXNob2xkU3EgPSBtYXhUaHJlc2hvbGQgKiBtYXhUaHJlc2hvbGQ7XG5cdGxldCBjbG9zZXN0RGlzdGFuY2VTcSA9IEluZmluaXR5O1xuXHRsZXQgY2xvc2VzdERpc3RhbmNlVHJpSW5kZXggPSBudWxsO1xuXHRidmguc2hhcGVjYXN0KFxuXG5cdFx0e1xuXG5cdFx0XHRib3VuZHNUcmF2ZXJzZU9yZGVyOiBib3ggPT4ge1xuXG5cdFx0XHRcdHRlbXAuY29weSggcG9pbnQgKS5jbGFtcCggYm94Lm1pbiwgYm94Lm1heCApO1xuXHRcdFx0XHRyZXR1cm4gdGVtcC5kaXN0YW5jZVRvU3F1YXJlZCggcG9pbnQgKTtcblxuXHRcdFx0fSxcblxuXHRcdFx0aW50ZXJzZWN0c0JvdW5kczogKCBib3gsIGlzTGVhZiwgc2NvcmUgKSA9PiB7XG5cblx0XHRcdFx0cmV0dXJuIHNjb3JlIDwgY2xvc2VzdERpc3RhbmNlU3EgJiYgc2NvcmUgPCBtYXhUaHJlc2hvbGRTcTtcblxuXHRcdFx0fSxcblxuXHRcdFx0aW50ZXJzZWN0c1RyaWFuZ2xlOiAoIHRyaSwgdHJpSW5kZXggKSA9PiB7XG5cblx0XHRcdFx0dHJpLmNsb3Nlc3RQb2ludFRvUG9pbnQoIHBvaW50LCB0ZW1wICk7XG5cdFx0XHRcdGNvbnN0IGRpc3RTcSA9IHBvaW50LmRpc3RhbmNlVG9TcXVhcmVkKCB0ZW1wICk7XG5cdFx0XHRcdGlmICggZGlzdFNxIDwgY2xvc2VzdERpc3RhbmNlU3EgKSB7XG5cblx0XHRcdFx0XHR0ZW1wMS5jb3B5KCB0ZW1wICk7XG5cdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlU3EgPSBkaXN0U3E7XG5cdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlVHJpSW5kZXggPSB0cmlJbmRleDtcblxuXHRcdFx0XHR9XG5cblx0XHRcdFx0aWYgKCBkaXN0U3EgPCBtaW5UaHJlc2hvbGRTcSApIHtcblxuXHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9LFxuXG5cdFx0fVxuXG5cdCk7XG5cblx0aWYgKCBjbG9zZXN0RGlzdGFuY2VTcSA9PT0gSW5maW5pdHkgKSByZXR1cm4gbnVsbDtcblxuXHRjb25zdCBjbG9zZXN0RGlzdGFuY2UgPSBNYXRoLnNxcnQoIGNsb3Nlc3REaXN0YW5jZVNxICk7XG5cblx0aWYgKCAhIHRhcmdldC5wb2ludCApIHRhcmdldC5wb2ludCA9IHRlbXAxLmNsb25lKCk7XG5cdGVsc2UgdGFyZ2V0LnBvaW50LmNvcHkoIHRlbXAxICk7XG5cdHRhcmdldC5kaXN0YW5jZSA9IGNsb3Nlc3REaXN0YW5jZSxcblx0dGFyZ2V0LmZhY2VJbmRleCA9IGNsb3Nlc3REaXN0YW5jZVRyaUluZGV4O1xuXG5cdHJldHVybiB0YXJnZXQ7XG5cbn1cbiIsICJpbXBvcnQgeyBWZWN0b3IzLCBWZWN0b3IyLCBUcmlhbmdsZSwgRG91YmxlU2lkZSwgQmFja1NpZGUsIFJFVklTSU9OIH0gZnJvbSAndGhyZWUnO1xuXG5jb25zdCBJU19HVF9SRVZJU0lPTl8xNjkgPSBwYXJzZUludCggUkVWSVNJT04gKSA+PSAxNjk7XG5jb25zdCBJU19MVF9SRVZJU0lPTl8xNjEgPSBwYXJzZUludCggUkVWSVNJT04gKSA8PSAxNjE7XG5cbi8vIFJpcHBlZCBhbmQgbW9kaWZpZWQgRnJvbSBUSFJFRS5qcyBNZXNoIHJheWNhc3Rcbi8vIGh0dHBzOi8vZ2l0aHViLmNvbS9tcmRvb2IvdGhyZWUuanMvYmxvYi8wYWE4N2M5OTlmZTYxZTIxNmMxMTMzZmJhN2E5NTc3MmI1MDNlZGRmL3NyYy9vYmplY3RzL01lc2guanMjTDExNVxuY29uc3QgX3ZBID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCBfdkIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IF92QyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXG5jb25zdCBfdXZBID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IyKCk7XG5jb25zdCBfdXZCID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IyKCk7XG5jb25zdCBfdXZDID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IyKCk7XG5cbmNvbnN0IF9ub3JtYWxBID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCBfbm9ybWFsQiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuY29uc3QgX25vcm1hbEMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblxuY29uc3QgX2ludGVyc2VjdGlvblBvaW50ID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5mdW5jdGlvbiBjaGVja0ludGVyc2VjdGlvbiggcmF5LCBwQSwgcEIsIHBDLCBwb2ludCwgc2lkZSwgbmVhciwgZmFyICkge1xuXG5cdGxldCBpbnRlcnNlY3Q7XG5cdGlmICggc2lkZSA9PT0gQmFja1NpZGUgKSB7XG5cblx0XHRpbnRlcnNlY3QgPSByYXkuaW50ZXJzZWN0VHJpYW5nbGUoIHBDLCBwQiwgcEEsIHRydWUsIHBvaW50ICk7XG5cblx0fSBlbHNlIHtcblxuXHRcdGludGVyc2VjdCA9IHJheS5pbnRlcnNlY3RUcmlhbmdsZSggcEEsIHBCLCBwQywgc2lkZSAhPT0gRG91YmxlU2lkZSwgcG9pbnQgKTtcblxuXHR9XG5cblx0aWYgKCBpbnRlcnNlY3QgPT09IG51bGwgKSByZXR1cm4gbnVsbDtcblxuXHRjb25zdCBkaXN0YW5jZSA9IHJheS5vcmlnaW4uZGlzdGFuY2VUbyggcG9pbnQgKTtcblxuXHRpZiAoIGRpc3RhbmNlIDwgbmVhciB8fCBkaXN0YW5jZSA+IGZhciApIHJldHVybiBudWxsO1xuXG5cdHJldHVybiB7XG5cblx0XHRkaXN0YW5jZTogZGlzdGFuY2UsXG5cdFx0cG9pbnQ6IHBvaW50LmNsb25lKCksXG5cblx0fTtcblxufVxuXG5mdW5jdGlvbiBjaGVja0J1ZmZlckdlb21ldHJ5SW50ZXJzZWN0aW9uKCByYXksIHBvc2l0aW9uLCBub3JtYWwsIHV2LCB1djEsIGEsIGIsIGMsIHNpZGUsIG5lYXIsIGZhciApIHtcblxuXHRfdkEuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggcG9zaXRpb24sIGEgKTtcblx0X3ZCLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHBvc2l0aW9uLCBiICk7XG5cdF92Qy5mcm9tQnVmZmVyQXR0cmlidXRlKCBwb3NpdGlvbiwgYyApO1xuXG5cdGNvbnN0IGludGVyc2VjdGlvbiA9IGNoZWNrSW50ZXJzZWN0aW9uKCByYXksIF92QSwgX3ZCLCBfdkMsIF9pbnRlcnNlY3Rpb25Qb2ludCwgc2lkZSwgbmVhciwgZmFyICk7XG5cblx0aWYgKCBpbnRlcnNlY3Rpb24gKSB7XG5cblx0XHRpZiAoIHV2ICkge1xuXG5cdFx0XHRfdXZBLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHV2LCBhICk7XG5cdFx0XHRfdXZCLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHV2LCBiICk7XG5cdFx0XHRfdXZDLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHV2LCBjICk7XG5cblx0XHRcdGludGVyc2VjdGlvbi51diA9IG5ldyBWZWN0b3IyKCk7XG5cdFx0XHRjb25zdCByZXMgPSBUcmlhbmdsZS5nZXRJbnRlcnBvbGF0aW9uKCBfaW50ZXJzZWN0aW9uUG9pbnQsIF92QSwgX3ZCLCBfdkMsIF91dkEsIF91dkIsIF91dkMsIGludGVyc2VjdGlvbi51diApO1xuXHRcdFx0aWYgKCAhIElTX0dUX1JFVklTSU9OXzE2OSApIHtcblxuXHRcdFx0XHRpbnRlcnNlY3Rpb24udXYgPSByZXM7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdGlmICggdXYxICkge1xuXG5cdFx0XHRfdXZBLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHV2MSwgYSApO1xuXHRcdFx0X3V2Qi5mcm9tQnVmZmVyQXR0cmlidXRlKCB1djEsIGIgKTtcblx0XHRcdF91dkMuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggdXYxLCBjICk7XG5cblx0XHRcdGludGVyc2VjdGlvbi51djEgPSBuZXcgVmVjdG9yMigpO1xuXHRcdFx0Y29uc3QgcmVzID0gVHJpYW5nbGUuZ2V0SW50ZXJwb2xhdGlvbiggX2ludGVyc2VjdGlvblBvaW50LCBfdkEsIF92QiwgX3ZDLCBfdXZBLCBfdXZCLCBfdXZDLCBpbnRlcnNlY3Rpb24udXYxICk7XG5cdFx0XHRpZiAoICEgSVNfR1RfUkVWSVNJT05fMTY5ICkge1xuXG5cdFx0XHRcdGludGVyc2VjdGlvbi51djEgPSByZXM7XG5cblx0XHRcdH1cblxuXHRcdFx0aWYgKCBJU19MVF9SRVZJU0lPTl8xNjEgKSB7XG5cblx0XHRcdFx0aW50ZXJzZWN0aW9uLnV2MiA9IGludGVyc2VjdGlvbi51djE7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdGlmICggbm9ybWFsICkge1xuXG5cdFx0XHRfbm9ybWFsQS5mcm9tQnVmZmVyQXR0cmlidXRlKCBub3JtYWwsIGEgKTtcblx0XHRcdF9ub3JtYWxCLmZyb21CdWZmZXJBdHRyaWJ1dGUoIG5vcm1hbCwgYiApO1xuXHRcdFx0X25vcm1hbEMuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggbm9ybWFsLCBjICk7XG5cblx0XHRcdGludGVyc2VjdGlvbi5ub3JtYWwgPSBuZXcgVmVjdG9yMygpO1xuXHRcdFx0Y29uc3QgcmVzID0gVHJpYW5nbGUuZ2V0SW50ZXJwb2xhdGlvbiggX2ludGVyc2VjdGlvblBvaW50LCBfdkEsIF92QiwgX3ZDLCBfbm9ybWFsQSwgX25vcm1hbEIsIF9ub3JtYWxDLCBpbnRlcnNlY3Rpb24ubm9ybWFsICk7XG5cdFx0XHRpZiAoIGludGVyc2VjdGlvbi5ub3JtYWwuZG90KCByYXkuZGlyZWN0aW9uICkgPiAwICkge1xuXG5cdFx0XHRcdGludGVyc2VjdGlvbi5ub3JtYWwubXVsdGlwbHlTY2FsYXIoIC0gMSApO1xuXG5cdFx0XHR9XG5cblx0XHRcdGlmICggISBJU19HVF9SRVZJU0lPTl8xNjkgKSB7XG5cblx0XHRcdFx0aW50ZXJzZWN0aW9uLm5vcm1hbCA9IHJlcztcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0Y29uc3QgZmFjZSA9IHtcblx0XHRcdGE6IGEsXG5cdFx0XHRiOiBiLFxuXHRcdFx0YzogYyxcblx0XHRcdG5vcm1hbDogbmV3IFZlY3RvcjMoKSxcblx0XHRcdG1hdGVyaWFsSW5kZXg6IDBcblx0XHR9O1xuXG5cdFx0VHJpYW5nbGUuZ2V0Tm9ybWFsKCBfdkEsIF92QiwgX3ZDLCBmYWNlLm5vcm1hbCApO1xuXG5cdFx0aW50ZXJzZWN0aW9uLmZhY2UgPSBmYWNlO1xuXHRcdGludGVyc2VjdGlvbi5mYWNlSW5kZXggPSBhO1xuXG5cdFx0aWYgKCBJU19HVF9SRVZJU0lPTl8xNjkgKSB7XG5cblx0XHRcdGNvbnN0IGJhcnljb29yZCA9IG5ldyBWZWN0b3IzKCk7XG5cdFx0XHRUcmlhbmdsZS5nZXRCYXJ5Y29vcmQoIF9pbnRlcnNlY3Rpb25Qb2ludCwgX3ZBLCBfdkIsIF92QywgYmFyeWNvb3JkICk7XG5cblx0XHRcdGludGVyc2VjdGlvbi5iYXJ5Y29vcmQgPSBiYXJ5Y29vcmQ7XG5cblx0XHR9XG5cblx0fVxuXG5cdHJldHVybiBpbnRlcnNlY3Rpb247XG5cbn1cblxuZnVuY3Rpb24gZ2V0U2lkZSggbWF0ZXJpYWxPclNpZGUgKSB7XG5cblx0cmV0dXJuIG1hdGVyaWFsT3JTaWRlICYmIG1hdGVyaWFsT3JTaWRlLmlzTWF0ZXJpYWwgPyBtYXRlcmlhbE9yU2lkZS5zaWRlIDogbWF0ZXJpYWxPclNpZGU7XG5cbn1cblxuLy8gaHR0cHM6Ly9naXRodWIuY29tL21yZG9vYi90aHJlZS5qcy9ibG9iLzBhYTg3Yzk5OWZlNjFlMjE2YzExMzNmYmE3YTk1NzcyYjUwM2VkZGYvc3JjL29iamVjdHMvTWVzaC5qcyNMMjU4XG5leHBvcnQgZnVuY3Rpb24gaW50ZXJzZWN0VHJpKCBnZW9tZXRyeSwgbWF0ZXJpYWxPclNpZGUsIHJheSwgdHJpLCBpbnRlcnNlY3Rpb25zLCBuZWFyLCBmYXIgKSB7XG5cblx0Y29uc3QgdHJpT2Zmc2V0ID0gdHJpICogMztcblx0bGV0IGEgPSB0cmlPZmZzZXQgKyAwO1xuXHRsZXQgYiA9IHRyaU9mZnNldCArIDE7XG5cdGxldCBjID0gdHJpT2Zmc2V0ICsgMjtcblxuXHRjb25zdCB7IGluZGV4LCBncm91cHMgfSA9IGdlb21ldHJ5O1xuXHRpZiAoIGdlb21ldHJ5LmluZGV4ICkge1xuXG5cdFx0YSA9IGluZGV4LmdldFgoIGEgKTtcblx0XHRiID0gaW5kZXguZ2V0WCggYiApO1xuXHRcdGMgPSBpbmRleC5nZXRYKCBjICk7XG5cblx0fVxuXG5cdGNvbnN0IHsgcG9zaXRpb24sIG5vcm1hbCwgdXYsIHV2MSB9ID0gZ2VvbWV0cnkuYXR0cmlidXRlcztcblx0aWYgKCBBcnJheS5pc0FycmF5KCBtYXRlcmlhbE9yU2lkZSApICkge1xuXG5cdFx0Ly8gY2hlY2sgd2hpY2ggZ3JvdXBzIGEgdHJpYW5nbGUgaXMgcHJlc2VudCBpbiBhbmQgcnVuIHRoZSBpbnRlcnNlY3Rpb25zXG5cdFx0Ly8gVE9ETzogd2Ugc2hvdWxkbid0IG5lZWQgdG8gcnVuIGFuZCBpbnRlcnNlY3Rpb24gdGVzdCBtdWx0aXBsZSB0aW1lc1xuXHRcdGNvbnN0IGZpcnN0SW5kZXggPSB0cmkgKiAzO1xuXHRcdGZvciAoIGxldCBpID0gMCwgbCA9IGdyb3Vwcy5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCB7IHN0YXJ0LCBjb3VudCwgbWF0ZXJpYWxJbmRleCB9ID0gZ3JvdXBzWyBpIF07XG5cdFx0XHRpZiAoIGZpcnN0SW5kZXggPj0gc3RhcnQgJiYgZmlyc3RJbmRleCA8IHN0YXJ0ICsgY291bnQgKSB7XG5cblx0XHRcdFx0Y29uc3Qgc2lkZSA9IGdldFNpZGUoIG1hdGVyaWFsT3JTaWRlWyBtYXRlcmlhbEluZGV4IF0gKTtcblx0XHRcdFx0Y29uc3QgaW50ZXJzZWN0aW9uID0gY2hlY2tCdWZmZXJHZW9tZXRyeUludGVyc2VjdGlvbiggcmF5LCBwb3NpdGlvbiwgbm9ybWFsLCB1diwgdXYxLCBhLCBiLCBjLCBzaWRlLCBuZWFyLCBmYXIgKTtcblx0XHRcdFx0aWYgKCBpbnRlcnNlY3Rpb24gKSB7XG5cblx0XHRcdFx0XHRpbnRlcnNlY3Rpb24uZmFjZUluZGV4ID0gdHJpO1xuXHRcdFx0XHRcdGludGVyc2VjdGlvbi5mYWNlLm1hdGVyaWFsSW5kZXggPSBtYXRlcmlhbEluZGV4O1xuXG5cdFx0XHRcdFx0aWYgKCBpbnRlcnNlY3Rpb25zICkge1xuXG5cdFx0XHRcdFx0XHRpbnRlcnNlY3Rpb25zLnB1c2goIGludGVyc2VjdGlvbiApO1xuXG5cdFx0XHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRcdFx0cmV0dXJuIGludGVyc2VjdGlvbjtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHR9IGVsc2Uge1xuXG5cdFx0Ly8gcnVuIHRoZSBpbnRlcnNlY3Rpb24gZm9yIHRoZSBzaW5nbGUgbWF0ZXJpYWxcblx0XHRjb25zdCBzaWRlID0gZ2V0U2lkZSggbWF0ZXJpYWxPclNpZGUgKTtcblx0XHRjb25zdCBpbnRlcnNlY3Rpb24gPSBjaGVja0J1ZmZlckdlb21ldHJ5SW50ZXJzZWN0aW9uKCByYXksIHBvc2l0aW9uLCBub3JtYWwsIHV2LCB1djEsIGEsIGIsIGMsIHNpZGUsIG5lYXIsIGZhciApO1xuXHRcdGlmICggaW50ZXJzZWN0aW9uICkge1xuXG5cdFx0XHRpbnRlcnNlY3Rpb24uZmFjZUluZGV4ID0gdHJpO1xuXHRcdFx0aW50ZXJzZWN0aW9uLmZhY2UubWF0ZXJpYWxJbmRleCA9IDA7XG5cblx0XHRcdGlmICggaW50ZXJzZWN0aW9ucyApIHtcblxuXHRcdFx0XHRpbnRlcnNlY3Rpb25zLnB1c2goIGludGVyc2VjdGlvbiApO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdHJldHVybiBpbnRlcnNlY3Rpb247XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHR9XG5cblx0cmV0dXJuIG51bGw7XG5cbn1cbiIsICIvKiogQGltcG9ydCB7IEJ1ZmZlckdlb21ldHJ5IH0gZnJvbSAndGhyZWUnICovXG5pbXBvcnQgeyBWZWN0b3IyLCBWZWN0b3IzLCBUcmlhbmdsZSB9IGZyb20gJ3RocmVlJztcblxuLy8gc2V0cyB0aGUgdmVydGljZXMgb2YgdHJpYW5nbGUgYHRyaWAgd2l0aCB0aGUgMyB2ZXJ0aWNlcyBhZnRlciBpXG5leHBvcnQgZnVuY3Rpb24gc2V0VHJpYW5nbGUoIHRyaSwgaSwgaW5kZXgsIHBvcyApIHtcblxuXHRjb25zdCB0YSA9IHRyaS5hO1xuXHRjb25zdCB0YiA9IHRyaS5iO1xuXHRjb25zdCB0YyA9IHRyaS5jO1xuXG5cdGxldCBpMCA9IGk7XG5cdGxldCBpMSA9IGkgKyAxO1xuXHRsZXQgaTIgPSBpICsgMjtcblx0aWYgKCBpbmRleCApIHtcblxuXHRcdGkwID0gaW5kZXguZ2V0WCggaTAgKTtcblx0XHRpMSA9IGluZGV4LmdldFgoIGkxICk7XG5cdFx0aTIgPSBpbmRleC5nZXRYKCBpMiApO1xuXG5cdH1cblxuXHR0YS54ID0gcG9zLmdldFgoIGkwICk7XG5cdHRhLnkgPSBwb3MuZ2V0WSggaTAgKTtcblx0dGEueiA9IHBvcy5nZXRaKCBpMCApO1xuXG5cdHRiLnggPSBwb3MuZ2V0WCggaTEgKTtcblx0dGIueSA9IHBvcy5nZXRZKCBpMSApO1xuXHR0Yi56ID0gcG9zLmdldFooIGkxICk7XG5cblx0dGMueCA9IHBvcy5nZXRYKCBpMiApO1xuXHR0Yy55ID0gcG9zLmdldFkoIGkyICk7XG5cdHRjLnogPSBwb3MuZ2V0WiggaTIgKTtcblxufVxuXG5jb25zdCB0ZW1wVjEgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IHRlbXBWMiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuY29uc3QgdGVtcFYzID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCB0ZW1wVVYxID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IyKCk7XG5jb25zdCB0ZW1wVVYyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IyKCk7XG5jb25zdCB0ZW1wVVYzID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IyKCk7XG5cbi8qKlxuICogQHR5cGVkZWYge09iamVjdH0gSGl0VHJpYW5nbGVJbmZvXG4gKiBAcHJvcGVydHkge3sgYTogbnVtYmVyLCBiOiBudW1iZXIsIGM6IG51bWJlciwgbWF0ZXJpYWxJbmRleDogbnVtYmVyLCBub3JtYWw6IFZlY3RvcjMgfX0gZmFjZVxuICogICBUcmlhbmdsZSB2ZXJ0ZXggaW5kaWNlcywgbWF0ZXJpYWwgaW5kZXgsIGFuZCBmYWNlIG5vcm1hbC5cbiAqIEBwcm9wZXJ0eSB7VmVjdG9yMnxudWxsfSB1diAtIFVWIGNvb3JkaW5hdGVzIGF0IHRoZSBoaXQgcG9pbnQsIG9yIGBudWxsYCBpZiBubyBVViBhdHRyaWJ1dGUgaXMgcHJlc2VudC5cbiAqIEBwcm9wZXJ0eSB7VmVjdG9yM30gYmFyeWNvb3JkIC0gQmFyeWNlbnRyaWMgY29vcmRpbmF0ZXMgb2YgdGhlIGhpdCBwb2ludCB3aXRoaW4gdGhlIHRyaWFuZ2xlLlxuICovXG5cbi8qKlxuICogQ29tcHV0ZXMgaGl0LXBvaW50IGluZm9ybWF0aW9uIGZvciBhIHBvaW50IG9uIGEgdHJpYW5nbGUgd2l0aGluIGEgYEJ1ZmZlckdlb21ldHJ5YC4gUmV0dXJuc1xuICogdGhlIGZhY2UgdmVydGV4IGluZGljZXMsIGZhY2Ugbm9ybWFsLCBtYXRlcmlhbCBpbmRleCwgVVYgY29vcmRpbmF0ZXMsIGFuZCBiYXJ5Y2VudHJpYyBjb29yZGluYXRlcy5cbiAqIFVzZWZ1bCBmb3IgcmV0cmlldmluZyBkZXRhaWxlZCBoaXQgZGF0YSBhZnRlciBhIGNhbGwgdG8gYE1lc2hCVkguY2xvc2VzdFBvaW50VG9Qb2ludGAgb3JcbiAqIGBNZXNoQlZILmNsb3Nlc3RQb2ludFRvR2VvbWV0cnlgLlxuICpcbiAqIEBzZWN0aW9uIEZ1bmN0aW9uc1xuICogQHBhcmFtIHtWZWN0b3IzfSBwb2ludCAtIFRoZSBwb2ludCBvbiB0aGUgdHJpYW5nbGUgc3VyZmFjZSAoaW4gdGhlIGdlb21ldHJ5J3MgbG9jYWwgc3BhY2UpLlxuICogQHBhcmFtIHtCdWZmZXJHZW9tZXRyeX0gZ2VvbWV0cnkgLSBUaGUgZ2VvbWV0cnkgY29udGFpbmluZyB0aGUgdHJpYW5nbGUuXG4gKiBAcGFyYW0ge251bWJlcn0gdHJpYW5nbGVJbmRleCAtIFRoZSBpbmRleCBvZiB0aGUgdHJpYW5nbGUgd2l0aGluIHRoZSBnZW9tZXRyeS5cbiAqIEBwYXJhbSB7SGl0VHJpYW5nbGVJbmZvfSBbdGFyZ2V0XSAtIE9wdGlvbmFsIG9iamVjdCB0byB3cml0ZSByZXN1bHRzIGludG8uIFJldXNlcyBleGlzdGluZ1xuICogICBgZmFjZWAsIGB1dmAsIGFuZCBgYmFyeWNvb3JkYCBzdWItb2JqZWN0cyBpZiBwcmVzZW50LlxuICogQHJldHVybnMge0hpdFRyaWFuZ2xlSW5mb31cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldFRyaWFuZ2xlSGl0UG9pbnRJbmZvKCBwb2ludCwgZ2VvbWV0cnksIHRyaWFuZ2xlSW5kZXgsIHRhcmdldCApIHtcblxuXHRjb25zdCBpbmRpY2VzID0gZ2VvbWV0cnkuZ2V0SW5kZXgoKS5hcnJheTtcblx0Y29uc3QgcG9zaXRpb25zID0gZ2VvbWV0cnkuZ2V0QXR0cmlidXRlKCAncG9zaXRpb24nICk7XG5cdGNvbnN0IHV2cyA9IGdlb21ldHJ5LmdldEF0dHJpYnV0ZSggJ3V2JyApO1xuXG5cdGNvbnN0IGEgPSBpbmRpY2VzWyB0cmlhbmdsZUluZGV4ICogMyBdO1xuXHRjb25zdCBiID0gaW5kaWNlc1sgdHJpYW5nbGVJbmRleCAqIDMgKyAxIF07XG5cdGNvbnN0IGMgPSBpbmRpY2VzWyB0cmlhbmdsZUluZGV4ICogMyArIDIgXTtcblxuXHR0ZW1wVjEuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggcG9zaXRpb25zLCBhICk7XG5cdHRlbXBWMi5mcm9tQnVmZmVyQXR0cmlidXRlKCBwb3NpdGlvbnMsIGIgKTtcblx0dGVtcFYzLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHBvc2l0aW9ucywgYyApO1xuXG5cdC8vIGZpbmQgdGhlIGFzc29jaWF0ZWQgbWF0ZXJpYWwgaW5kZXhcblx0bGV0IG1hdGVyaWFsSW5kZXggPSAwO1xuXHRjb25zdCBncm91cHMgPSBnZW9tZXRyeS5ncm91cHM7XG5cdGNvbnN0IGZpcnN0VmVydGV4SW5kZXggPSB0cmlhbmdsZUluZGV4ICogMztcblx0Zm9yICggbGV0IGkgPSAwLCBsID0gZ3JvdXBzLmxlbmd0aDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRjb25zdCBncm91cCA9IGdyb3Vwc1sgaSBdO1xuXHRcdGNvbnN0IHsgc3RhcnQsIGNvdW50IH0gPSBncm91cDtcblx0XHRpZiAoIGZpcnN0VmVydGV4SW5kZXggPj0gc3RhcnQgJiYgZmlyc3RWZXJ0ZXhJbmRleCA8IHN0YXJ0ICsgY291bnQgKSB7XG5cblx0XHRcdG1hdGVyaWFsSW5kZXggPSBncm91cC5tYXRlcmlhbEluZGV4O1xuXHRcdFx0YnJlYWs7XG5cblx0XHR9XG5cblx0fVxuXG5cdC8vIGV4dHJhY3QgYmFyeWNvb3JkXG5cdGNvbnN0IGJhcnljb29yZCA9IHRhcmdldCAmJiB0YXJnZXQuYmFyeWNvb3JkID8gdGFyZ2V0LmJhcnljb29yZCA6IG5ldyBWZWN0b3IzKCk7XG5cdFRyaWFuZ2xlLmdldEJhcnljb29yZCggcG9pbnQsIHRlbXBWMSwgdGVtcFYyLCB0ZW1wVjMsIGJhcnljb29yZCApO1xuXG5cdC8vIGV4dHJhY3QgdXZzXG5cdGxldCB1diA9IG51bGw7XG5cdGlmICggdXZzICkge1xuXG5cdFx0dGVtcFVWMS5mcm9tQnVmZmVyQXR0cmlidXRlKCB1dnMsIGEgKTtcblx0XHR0ZW1wVVYyLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHV2cywgYiApO1xuXHRcdHRlbXBVVjMuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggdXZzLCBjICk7XG5cblx0XHRpZiAoIHRhcmdldCAmJiB0YXJnZXQudXYgKSB1diA9IHRhcmdldC51djtcblx0XHRlbHNlIHV2ID0gbmV3IFZlY3RvcjIoKTtcblxuXHRcdFRyaWFuZ2xlLmdldEludGVycG9sYXRpb24oIHBvaW50LCB0ZW1wVjEsIHRlbXBWMiwgdGVtcFYzLCB0ZW1wVVYxLCB0ZW1wVVYyLCB0ZW1wVVYzLCB1diApO1xuXG5cdH1cblxuXHQvLyBhZGp1c3QgdGhlIHByb3ZpZGVkIHRhcmdldCBvciBjcmVhdGUgYSBuZXcgb25lXG5cdGlmICggdGFyZ2V0ICkge1xuXG5cdFx0aWYgKCAhIHRhcmdldC5mYWNlICkgdGFyZ2V0LmZhY2UgPSB7IH07XG5cdFx0dGFyZ2V0LmZhY2UuYSA9IGE7XG5cdFx0dGFyZ2V0LmZhY2UuYiA9IGI7XG5cdFx0dGFyZ2V0LmZhY2UuYyA9IGM7XG5cdFx0dGFyZ2V0LmZhY2UubWF0ZXJpYWxJbmRleCA9IG1hdGVyaWFsSW5kZXg7XG5cdFx0aWYgKCAhIHRhcmdldC5mYWNlLm5vcm1hbCApIHRhcmdldC5mYWNlLm5vcm1hbCA9IG5ldyBWZWN0b3IzKCk7XG5cdFx0VHJpYW5nbGUuZ2V0Tm9ybWFsKCB0ZW1wVjEsIHRlbXBWMiwgdGVtcFYzLCB0YXJnZXQuZmFjZS5ub3JtYWwgKTtcblxuXHRcdGlmICggdXYgKSB0YXJnZXQudXYgPSB1djtcblx0XHR0YXJnZXQuYmFyeWNvb3JkID0gYmFyeWNvb3JkO1xuXG5cdFx0cmV0dXJuIHRhcmdldDtcblxuXHR9IGVsc2Uge1xuXG5cdFx0cmV0dXJuIHtcblx0XHRcdGZhY2U6IHtcblx0XHRcdFx0YTogYSxcblx0XHRcdFx0YjogYixcblx0XHRcdFx0YzogYyxcblx0XHRcdFx0bWF0ZXJpYWxJbmRleDogbWF0ZXJpYWxJbmRleCxcblx0XHRcdFx0bm9ybWFsOiBUcmlhbmdsZS5nZXROb3JtYWwoIHRlbXBWMSwgdGVtcFYyLCB0ZW1wVjMsIG5ldyBWZWN0b3IzKCkgKVxuXHRcdFx0fSxcblx0XHRcdHV2OiB1dixcblx0XHRcdGJhcnljb29yZDogYmFyeWNvb3JkLFxuXHRcdH07XG5cblx0fVxuXG59XG4iLCAiaW1wb3J0IHsgaW50ZXJzZWN0VHJpIH0gZnJvbSAnLi4vLi4vdXRpbHMvVGhyZWVSYXlJbnRlcnNlY3RVdGlsaXRpZXMuanMnO1xuaW1wb3J0IHsgc2V0VHJpYW5nbGUgfSBmcm9tICcuLi8uLi91dGlscy9UcmlhbmdsZVV0aWxpdGllcy5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuLyogVGhpcyBmaWxlIGlzIGdlbmVyYXRlZCBmcm9tIFwiaXRlcmF0aW9uVXRpbHMudGVtcGxhdGUuanNcIi4gKi9cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG5mdW5jdGlvbiBpbnRlcnNlY3RUcmlzKCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIG9mZnNldCwgY291bnQsIGludGVyc2VjdGlvbnMsIG5lYXIsIGZhciApIHtcblxuXHRjb25zdCB7IGdlb21ldHJ5LCBfaW5kaXJlY3RCdWZmZXIgfSA9IGJ2aDtcblx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGVuZCA9IG9mZnNldCArIGNvdW50OyBpIDwgZW5kOyBpICsrICkge1xuXG5cblx0XHRpbnRlcnNlY3RUcmkoIGdlb21ldHJ5LCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBpLCBpbnRlcnNlY3Rpb25zLCBuZWFyLCBmYXIgKTtcblxuXG5cdH1cblxufVxuXG5mdW5jdGlvbiBpbnRlcnNlY3RDbG9zZXN0VHJpKCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIG9mZnNldCwgY291bnQsIG5lYXIsIGZhciApIHtcblxuXHRjb25zdCB7IGdlb21ldHJ5LCBfaW5kaXJlY3RCdWZmZXIgfSA9IGJ2aDtcblx0bGV0IGRpc3QgPSBJbmZpbml0eTtcblx0bGV0IHJlcyA9IG51bGw7XG5cdGZvciAoIGxldCBpID0gb2Zmc2V0LCBlbmQgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGVuZDsgaSArKyApIHtcblxuXHRcdGxldCBpbnRlcnNlY3Rpb247XG5cblx0XHRpbnRlcnNlY3Rpb24gPSBpbnRlcnNlY3RUcmkoIGdlb21ldHJ5LCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBpLCBudWxsLCBuZWFyLCBmYXIgKTtcblxuXG5cdFx0aWYgKCBpbnRlcnNlY3Rpb24gJiYgaW50ZXJzZWN0aW9uLmRpc3RhbmNlIDwgZGlzdCApIHtcblxuXHRcdFx0cmVzID0gaW50ZXJzZWN0aW9uO1xuXHRcdFx0ZGlzdCA9IGludGVyc2VjdGlvbi5kaXN0YW5jZTtcblxuXHRcdH1cblxuXHR9XG5cblx0cmV0dXJuIHJlcztcblxufVxuXG5mdW5jdGlvbiBpdGVyYXRlT3ZlclRyaWFuZ2xlcyhcblx0b2Zmc2V0LFxuXHRjb3VudCxcblx0YnZoLFxuXHRpbnRlcnNlY3RzVHJpYW5nbGVGdW5jLFxuXHRjb250YWluZWQsXG5cdGRlcHRoLFxuXHR0cmlhbmdsZVxuKSB7XG5cblx0Y29uc3QgeyBnZW9tZXRyeSB9ID0gYnZoO1xuXHRjb25zdCB7IGluZGV4IH0gPSBnZW9tZXRyeTtcblx0Y29uc3QgcG9zID0gZ2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBjb3VudCArIG9mZnNldDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRsZXQgdHJpO1xuXG5cdFx0dHJpID0gaTtcblxuXHRcdHNldFRyaWFuZ2xlKCB0cmlhbmdsZSwgdHJpICogMywgaW5kZXgsIHBvcyApO1xuXHRcdHRyaWFuZ2xlLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdGlmICggaW50ZXJzZWN0c1RyaWFuZ2xlRnVuYyggdHJpYW5nbGUsIHRyaSwgY29udGFpbmVkLCBkZXB0aCApICkge1xuXG5cdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdH1cblxuXHR9XG5cblx0cmV0dXJuIGZhbHNlO1xuXG59XG5cbmV4cG9ydCB7IGludGVyc2VjdENsb3Nlc3RUcmksIGludGVyc2VjdFRyaXMsIGl0ZXJhdGVPdmVyVHJpYW5nbGVzIH07XG4iLCAiaW1wb3J0IHsgVUlOVDMyX1BFUl9OT0RFLCBCWVRFU19QRVJfTk9ERSB9IGZyb20gJy4uL0NvbnN0YW50cy5qcyc7XG5pbXBvcnQgeyBJU19MRUFGLCBPRkZTRVQsIENPVU5ULCBMRUZUX05PREUsIFJJR0hUX05PREUgfSBmcm9tICcuLi91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMnO1xuXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cbi8qIFRoaXMgZmlsZSBpcyBnZW5lcmF0ZWQgZnJvbSBcInJlZml0LnRlbXBsYXRlLmpzXCIuICovXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuZnVuY3Rpb24gcmVmaXQoIGJ2aCwgbm9kZUluZGljZXMgPSBudWxsICkge1xuXG5cdGlmICggbm9kZUluZGljZXMgJiYgQXJyYXkuaXNBcnJheSggbm9kZUluZGljZXMgKSApIHtcblxuXHRcdG5vZGVJbmRpY2VzID0gbmV3IFNldCggbm9kZUluZGljZXMgKTtcblxuXHR9XG5cblx0Y29uc3QgZ2VvbWV0cnkgPSBidmguZ2VvbWV0cnk7XG5cdGNvbnN0IGluZGV4QXJyID0gZ2VvbWV0cnkuaW5kZXggPyBnZW9tZXRyeS5pbmRleC5hcnJheSA6IG51bGw7XG5cdGNvbnN0IHBvc0F0dHIgPSBnZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXG5cdGxldCBidWZmZXIsIHVpbnQzMkFycmF5LCB1aW50MTZBcnJheSwgZmxvYXQzMkFycmF5O1xuXHRsZXQgYnl0ZU9mZnNldCA9IDA7XG5cdGNvbnN0IHJvb3RzID0gYnZoLl9yb290cztcblx0Zm9yICggbGV0IGkgPSAwLCBsID0gcm9vdHMubGVuZ3RoOyBpIDwgbDsgaSArKyApIHtcblxuXHRcdGJ1ZmZlciA9IHJvb3RzWyBpIF07XG5cdFx0dWludDMyQXJyYXkgPSBuZXcgVWludDMyQXJyYXkoIGJ1ZmZlciApO1xuXHRcdHVpbnQxNkFycmF5ID0gbmV3IFVpbnQxNkFycmF5KCBidWZmZXIgKTtcblx0XHRmbG9hdDMyQXJyYXkgPSBuZXcgRmxvYXQzMkFycmF5KCBidWZmZXIgKTtcblxuXHRcdF90cmF2ZXJzZSggMCwgYnl0ZU9mZnNldCApO1xuXHRcdGJ5dGVPZmZzZXQgKz0gYnVmZmVyLmJ5dGVMZW5ndGg7XG5cblx0fVxuXG5cdGZ1bmN0aW9uIF90cmF2ZXJzZSggbm9kZUluZGV4MzIsIGJ5dGVPZmZzZXQsIGZvcmNlID0gZmFsc2UgKSB7XG5cblx0XHRjb25zdCBub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblx0XHRpZiAoIElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApICkge1xuXG5cdFx0XHRjb25zdCBvZmZzZXQgPSBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdFx0Y29uc3QgY291bnQgPSBDT1VOVCggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cblx0XHRcdGxldCBtaW54ID0gSW5maW5pdHk7XG5cdFx0XHRsZXQgbWlueSA9IEluZmluaXR5O1xuXHRcdFx0bGV0IG1pbnogPSBJbmZpbml0eTtcblx0XHRcdGxldCBtYXh4ID0gLSBJbmZpbml0eTtcblx0XHRcdGxldCBtYXh5ID0gLSBJbmZpbml0eTtcblx0XHRcdGxldCBtYXh6ID0gLSBJbmZpbml0eTtcblxuXG5cdFx0XHRmb3IgKCBsZXQgaSA9IDMgKiBvZmZzZXQsIGwgPSAzICogKCBvZmZzZXQgKyBjb3VudCApOyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0XHRsZXQgaW5kZXggPSBpbmRleEFyclsgaSBdO1xuXHRcdFx0XHRjb25zdCB4ID0gcG9zQXR0ci5nZXRYKCBpbmRleCApO1xuXHRcdFx0XHRjb25zdCB5ID0gcG9zQXR0ci5nZXRZKCBpbmRleCApO1xuXHRcdFx0XHRjb25zdCB6ID0gcG9zQXR0ci5nZXRaKCBpbmRleCApO1xuXG5cdFx0XHRcdGlmICggeCA8IG1pbnggKSBtaW54ID0geDtcblx0XHRcdFx0aWYgKCB4ID4gbWF4eCApIG1heHggPSB4O1xuXG5cdFx0XHRcdGlmICggeSA8IG1pbnkgKSBtaW55ID0geTtcblx0XHRcdFx0aWYgKCB5ID4gbWF4eSApIG1heHkgPSB5O1xuXG5cdFx0XHRcdGlmICggeiA8IG1pbnogKSBtaW56ID0gejtcblx0XHRcdFx0aWYgKCB6ID4gbWF4eiApIG1heHogPSB6O1xuXG5cdFx0XHR9XG5cblxuXHRcdFx0aWYgKFxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgMCBdICE9PSBtaW54IHx8XG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAxIF0gIT09IG1pbnkgfHxcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDIgXSAhPT0gbWlueiB8fFxuXG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAzIF0gIT09IG1heHggfHxcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDQgXSAhPT0gbWF4eSB8fFxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgNSBdICE9PSBtYXh6XG5cdFx0XHQpIHtcblxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgMCBdID0gbWlueDtcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDEgXSA9IG1pbnk7XG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAyIF0gPSBtaW56O1xuXG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAzIF0gPSBtYXh4O1xuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgNCBdID0gbWF4eTtcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDUgXSA9IG1heHo7XG5cblx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0XHR9XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRjb25zdCBsZWZ0ID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXHRcdFx0Y29uc3QgcmlnaHQgPSBSSUdIVF9OT0RFKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblxuXHRcdFx0Ly8gdGhlIGlkZW50aWZ5aW5nIG5vZGUgaW5kaWNlcyBwcm92aWRlZCBieSB0aGUgc2hhcGVjYXN0IGZ1bmN0aW9uIGluY2x1ZGUgb2Zmc2V0cyBvZiBhbGxcblx0XHRcdC8vIHJvb3QgYnVmZmVycyB0byBndWFyYW50ZWUgdGhleSdyZSB1bmlxdWUgYmV0d2VlbiByb290cyBzbyBvZmZzZXQgbGVmdCBhbmQgcmlnaHQgaW5kaWNlcyBoZXJlLlxuXHRcdFx0bGV0IGZvcmNlQ2hpbGRyZW4gPSBmb3JjZTtcblx0XHRcdGxldCBpbmNsdWRlc0xlZnQgPSBmYWxzZTtcblx0XHRcdGxldCBpbmNsdWRlc1JpZ2h0ID0gZmFsc2U7XG5cblx0XHRcdGlmICggbm9kZUluZGljZXMgKSB7XG5cblx0XHRcdFx0Ly8gaWYgd2Ugc2VlIHRoYXQgbmVpdGhlciB0aGUgbGVmdCBvciByaWdodCBjaGlsZCBhcmUgaW5jbHVkZWQgaW4gdGhlIHNldCB0aGF0IG5lZWQgdG8gYmUgdXBkYXRlZFxuXHRcdFx0XHQvLyB0aGVuIHdlIGFzc3VtZSB0aGF0IGFsbCBjaGlsZHJlbiBuZWVkIHRvIGJlIHVwZGF0ZWQuXG5cdFx0XHRcdGlmICggISBmb3JjZUNoaWxkcmVuICkge1xuXG5cdFx0XHRcdFx0Y29uc3QgbGVmdE5vZGVJZCA9IGxlZnQgLyBVSU5UMzJfUEVSX05PREUgKyBieXRlT2Zmc2V0IC8gQllURVNfUEVSX05PREU7XG5cdFx0XHRcdFx0Y29uc3QgcmlnaHROb2RlSWQgPSByaWdodCAvIFVJTlQzMl9QRVJfTk9ERSArIGJ5dGVPZmZzZXQgLyBCWVRFU19QRVJfTk9ERTtcblx0XHRcdFx0XHRpbmNsdWRlc0xlZnQgPSBub2RlSW5kaWNlcy5oYXMoIGxlZnROb2RlSWQgKTtcblx0XHRcdFx0XHRpbmNsdWRlc1JpZ2h0ID0gbm9kZUluZGljZXMuaGFzKCByaWdodE5vZGVJZCApO1xuXHRcdFx0XHRcdGZvcmNlQ2hpbGRyZW4gPSAhIGluY2x1ZGVzTGVmdCAmJiAhIGluY2x1ZGVzUmlnaHQ7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdGluY2x1ZGVzTGVmdCA9IHRydWU7XG5cdFx0XHRcdGluY2x1ZGVzUmlnaHQgPSB0cnVlO1xuXG5cdFx0XHR9XG5cblx0XHRcdGNvbnN0IHRyYXZlcnNlTGVmdCA9IGZvcmNlQ2hpbGRyZW4gfHwgaW5jbHVkZXNMZWZ0O1xuXHRcdFx0Y29uc3QgdHJhdmVyc2VSaWdodCA9IGZvcmNlQ2hpbGRyZW4gfHwgaW5jbHVkZXNSaWdodDtcblxuXHRcdFx0bGV0IGxlZnRDaGFuZ2UgPSBmYWxzZTtcblx0XHRcdGlmICggdHJhdmVyc2VMZWZ0ICkge1xuXG5cdFx0XHRcdGxlZnRDaGFuZ2UgPSBfdHJhdmVyc2UoIGxlZnQsIGJ5dGVPZmZzZXQsIGZvcmNlQ2hpbGRyZW4gKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRsZXQgcmlnaHRDaGFuZ2UgPSBmYWxzZTtcblx0XHRcdGlmICggdHJhdmVyc2VSaWdodCApIHtcblxuXHRcdFx0XHRyaWdodENoYW5nZSA9IF90cmF2ZXJzZSggcmlnaHQsIGJ5dGVPZmZzZXQsIGZvcmNlQ2hpbGRyZW4gKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRjb25zdCBkaWRDaGFuZ2UgPSBsZWZ0Q2hhbmdlIHx8IHJpZ2h0Q2hhbmdlO1xuXHRcdFx0aWYgKCBkaWRDaGFuZ2UgKSB7XG5cblx0XHRcdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0XHRcdGNvbnN0IGxlZnRfaSA9IGxlZnQgKyBpO1xuXHRcdFx0XHRcdGNvbnN0IHJpZ2h0X2kgPSByaWdodCArIGk7XG5cdFx0XHRcdFx0Y29uc3QgbWluTGVmdFZhbHVlID0gZmxvYXQzMkFycmF5WyBsZWZ0X2kgXTtcblx0XHRcdFx0XHRjb25zdCBtYXhMZWZ0VmFsdWUgPSBmbG9hdDMyQXJyYXlbIGxlZnRfaSArIDMgXTtcblx0XHRcdFx0XHRjb25zdCBtaW5SaWdodFZhbHVlID0gZmxvYXQzMkFycmF5WyByaWdodF9pIF07XG5cdFx0XHRcdFx0Y29uc3QgbWF4UmlnaHRWYWx1ZSA9IGZsb2F0MzJBcnJheVsgcmlnaHRfaSArIDMgXTtcblxuXHRcdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyBpIF0gPSBtaW5MZWZ0VmFsdWUgPCBtaW5SaWdodFZhbHVlID8gbWluTGVmdFZhbHVlIDogbWluUmlnaHRWYWx1ZTtcblx0XHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgaSArIDMgXSA9IG1heExlZnRWYWx1ZSA+IG1heFJpZ2h0VmFsdWUgPyBtYXhMZWZ0VmFsdWUgOiBtYXhSaWdodFZhbHVlO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cdFx0XHRyZXR1cm4gZGlkQ2hhbmdlO1xuXG5cdFx0fVxuXG5cdH1cblxufVxuXG5leHBvcnQgeyByZWZpdCB9O1xuIiwgIlxuZXhwb3J0IGZ1bmN0aW9uIGludGVyc2VjdHNOb2RlQm91bmRzKCBub2RlSW5kZXgzMiwgYXJyYXksIHJheSwgbmVhciwgZmFyICkge1xuXG5cdC8vIFRoaXMgZnVuY3Rpb24gcGVyZm9ybXMgaW50ZXJzZWN0aW9uIHRlc3RzIHNpbWlsYXIgdG8gUmF5LmludGVyc2VjdEJveCBpbiB0aHJlZS5qcyxcblx0Ly8gd2l0aCB0aGUgZGlmZmVyZW5jZSB0aGF0IHRoZSBib3ggdmFsdWVzIGFyZSByZWFkIGZyb20gYW4gYXJyYXkgdG8gaW1wcm92ZSBwZXJmb3JtYW5jZS5cblxuXHRsZXQgdG1pbiwgdG1heCwgdHltaW4sIHR5bWF4LCB0em1pbiwgdHptYXg7XG5cblx0Y29uc3QgaW52ZGlyeCA9IDEgLyByYXkuZGlyZWN0aW9uLngsXG5cdFx0aW52ZGlyeSA9IDEgLyByYXkuZGlyZWN0aW9uLnksXG5cdFx0aW52ZGlyeiA9IDEgLyByYXkuZGlyZWN0aW9uLno7XG5cblx0Y29uc3Qgb3ggPSByYXkub3JpZ2luLng7XG5cdGNvbnN0IG95ID0gcmF5Lm9yaWdpbi55O1xuXHRjb25zdCBveiA9IHJheS5vcmlnaW4uejtcblxuXHRsZXQgbWlueCA9IGFycmF5WyBub2RlSW5kZXgzMiBdO1xuXHRsZXQgbWF4eCA9IGFycmF5WyBub2RlSW5kZXgzMiArIDMgXTtcblxuXHRsZXQgbWlueSA9IGFycmF5WyBub2RlSW5kZXgzMiArIDEgXTtcblx0bGV0IG1heHkgPSBhcnJheVsgbm9kZUluZGV4MzIgKyAzICsgMSBdO1xuXG5cdGxldCBtaW56ID0gYXJyYXlbIG5vZGVJbmRleDMyICsgMiBdO1xuXHRsZXQgbWF4eiA9IGFycmF5WyBub2RlSW5kZXgzMiArIDMgKyAyIF07XG5cblx0aWYgKCBpbnZkaXJ4ID49IDAgKSB7XG5cblx0XHR0bWluID0gKCBtaW54IC0gb3ggKSAqIGludmRpcng7XG5cdFx0dG1heCA9ICggbWF4eCAtIG94ICkgKiBpbnZkaXJ4O1xuXG5cdH0gZWxzZSB7XG5cblx0XHR0bWluID0gKCBtYXh4IC0gb3ggKSAqIGludmRpcng7XG5cdFx0dG1heCA9ICggbWlueCAtIG94ICkgKiBpbnZkaXJ4O1xuXG5cdH1cblxuXHRpZiAoIGludmRpcnkgPj0gMCApIHtcblxuXHRcdHR5bWluID0gKCBtaW55IC0gb3kgKSAqIGludmRpcnk7XG5cdFx0dHltYXggPSAoIG1heHkgLSBveSApICogaW52ZGlyeTtcblxuXHR9IGVsc2Uge1xuXG5cdFx0dHltaW4gPSAoIG1heHkgLSBveSApICogaW52ZGlyeTtcblx0XHR0eW1heCA9ICggbWlueSAtIG95ICkgKiBpbnZkaXJ5O1xuXG5cdH1cblxuXHRpZiAoICggdG1pbiA+IHR5bWF4ICkgfHwgKCB0eW1pbiA+IHRtYXggKSApIHJldHVybiBmYWxzZTtcblxuXHRpZiAoIHR5bWluID4gdG1pbiB8fCBpc05hTiggdG1pbiApICkgdG1pbiA9IHR5bWluO1xuXG5cdGlmICggdHltYXggPCB0bWF4IHx8IGlzTmFOKCB0bWF4ICkgKSB0bWF4ID0gdHltYXg7XG5cblx0aWYgKCBpbnZkaXJ6ID49IDAgKSB7XG5cblx0XHR0em1pbiA9ICggbWlueiAtIG96ICkgKiBpbnZkaXJ6O1xuXHRcdHR6bWF4ID0gKCBtYXh6IC0gb3ogKSAqIGludmRpcno7XG5cblx0fSBlbHNlIHtcblxuXHRcdHR6bWluID0gKCBtYXh6IC0gb3ogKSAqIGludmRpcno7XG5cdFx0dHptYXggPSAoIG1pbnogLSBveiApICogaW52ZGlyejtcblxuXHR9XG5cblx0aWYgKCAoIHRtaW4gPiB0em1heCApIHx8ICggdHptaW4gPiB0bWF4ICkgKSByZXR1cm4gZmFsc2U7XG5cblx0aWYgKCB0em1pbiA+IHRtaW4gfHwgdG1pbiAhPT0gdG1pbiApIHRtaW4gPSB0em1pbjtcblxuXHRpZiAoIHR6bWF4IDwgdG1heCB8fCB0bWF4ICE9PSB0bWF4ICkgdG1heCA9IHR6bWF4O1xuXG5cdC8vcmV0dXJuIHBvaW50IGNsb3Nlc3QgdG8gdGhlIHJheSAocG9zaXRpdmUgc2lkZSlcblxuXHRyZXR1cm4gdG1pbiA8PSBmYXIgJiYgdG1heCA+PSBuZWFyO1xuXG59XG4iLCAiaW1wb3J0IHsgaW50ZXJzZWN0VHJpIH0gZnJvbSAnLi4vLi4vdXRpbHMvVGhyZWVSYXlJbnRlcnNlY3RVdGlsaXRpZXMuanMnO1xuaW1wb3J0IHsgc2V0VHJpYW5nbGUgfSBmcm9tICcuLi8uLi91dGlscy9UcmlhbmdsZVV0aWxpdGllcy5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuLyogVGhpcyBmaWxlIGlzIGdlbmVyYXRlZCBmcm9tIFwiaXRlcmF0aW9uVXRpbHMudGVtcGxhdGUuanNcIi4gKi9cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG5mdW5jdGlvbiBpbnRlcnNlY3RUcmlzX2luZGlyZWN0KCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIG9mZnNldCwgY291bnQsIGludGVyc2VjdGlvbnMsIG5lYXIsIGZhciApIHtcblxuXHRjb25zdCB7IGdlb21ldHJ5LCBfaW5kaXJlY3RCdWZmZXIgfSA9IGJ2aDtcblx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGVuZCA9IG9mZnNldCArIGNvdW50OyBpIDwgZW5kOyBpICsrICkge1xuXG5cdFx0bGV0IHZpID0gX2luZGlyZWN0QnVmZmVyID8gX2luZGlyZWN0QnVmZmVyWyBpIF0gOiBpO1xuXHRcdGludGVyc2VjdFRyaSggZ2VvbWV0cnksIG1hdGVyaWFsT3JTaWRlLCByYXksIHZpLCBpbnRlcnNlY3Rpb25zLCBuZWFyLCBmYXIgKTtcblxuXG5cdH1cblxufVxuXG5mdW5jdGlvbiBpbnRlcnNlY3RDbG9zZXN0VHJpX2luZGlyZWN0KCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIG9mZnNldCwgY291bnQsIG5lYXIsIGZhciApIHtcblxuXHRjb25zdCB7IGdlb21ldHJ5LCBfaW5kaXJlY3RCdWZmZXIgfSA9IGJ2aDtcblx0bGV0IGRpc3QgPSBJbmZpbml0eTtcblx0bGV0IHJlcyA9IG51bGw7XG5cdGZvciAoIGxldCBpID0gb2Zmc2V0LCBlbmQgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGVuZDsgaSArKyApIHtcblxuXHRcdGxldCBpbnRlcnNlY3Rpb247XG5cdFx0aW50ZXJzZWN0aW9uID0gaW50ZXJzZWN0VHJpKCBnZW9tZXRyeSwgbWF0ZXJpYWxPclNpZGUsIHJheSwgX2luZGlyZWN0QnVmZmVyID8gX2luZGlyZWN0QnVmZmVyWyBpIF0gOiBpLCBudWxsLCBuZWFyLCBmYXIgKTtcblxuXG5cdFx0aWYgKCBpbnRlcnNlY3Rpb24gJiYgaW50ZXJzZWN0aW9uLmRpc3RhbmNlIDwgZGlzdCApIHtcblxuXHRcdFx0cmVzID0gaW50ZXJzZWN0aW9uO1xuXHRcdFx0ZGlzdCA9IGludGVyc2VjdGlvbi5kaXN0YW5jZTtcblxuXHRcdH1cblxuXHR9XG5cblx0cmV0dXJuIHJlcztcblxufVxuXG5mdW5jdGlvbiBpdGVyYXRlT3ZlclRyaWFuZ2xlc19pbmRpcmVjdChcblx0b2Zmc2V0LFxuXHRjb3VudCxcblx0YnZoLFxuXHRpbnRlcnNlY3RzVHJpYW5nbGVGdW5jLFxuXHRjb250YWluZWQsXG5cdGRlcHRoLFxuXHR0cmlhbmdsZVxuKSB7XG5cblx0Y29uc3QgeyBnZW9tZXRyeSB9ID0gYnZoO1xuXHRjb25zdCB7IGluZGV4IH0gPSBnZW9tZXRyeTtcblx0Y29uc3QgcG9zID0gZ2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBjb3VudCArIG9mZnNldDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRsZXQgdHJpO1xuXHRcdHRyaSA9IGJ2aC5yZXNvbHZlVHJpYW5nbGVJbmRleCggaSApO1xuXG5cdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlLCB0cmkgKiAzLCBpbmRleCwgcG9zICk7XG5cdFx0dHJpYW5nbGUubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0aWYgKCBpbnRlcnNlY3RzVHJpYW5nbGVGdW5jKCB0cmlhbmdsZSwgdHJpLCBjb250YWluZWQsIGRlcHRoICkgKSB7XG5cblx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0fVxuXG5cdH1cblxuXHRyZXR1cm4gZmFsc2U7XG5cbn1cblxuZXhwb3J0IHsgaW50ZXJzZWN0Q2xvc2VzdFRyaV9pbmRpcmVjdCwgaW50ZXJzZWN0VHJpc19pbmRpcmVjdCwgaXRlcmF0ZU92ZXJUcmlhbmdsZXNfaW5kaXJlY3QgfTtcbiIsICJpbXBvcnQgeyBpbnRlcnNlY3RzTm9kZUJvdW5kcyB9IGZyb20gJy4uL3V0aWxzL2ludGVyc2VjdFV0aWxzLmpzJztcbmltcG9ydCB7IElTX0xFQUYsIE9GRlNFVCwgQ09VTlQsIExFRlRfTk9ERSwgUklHSFRfTk9ERSB9IGZyb20gJy4uL3V0aWxzL25vZGVCdWZmZXJVdGlscy5qcyc7XG5pbXBvcnQgeyBCdWZmZXJTdGFjayB9IGZyb20gJy4uL3V0aWxzL0J1ZmZlclN0YWNrLmpzJztcbmltcG9ydCB7IGludGVyc2VjdFRyaXMgfSBmcm9tICcuLi91dGlscy9pdGVyYXRpb25VdGlscy5nZW5lcmF0ZWQuanMnO1xuaW1wb3J0ICcuLi91dGlscy9pdGVyYXRpb25VdGlsc19pbmRpcmVjdC5nZW5lcmF0ZWQuanMnO1xuXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuLyogVGhpcyBmaWxlIGlzIGdlbmVyYXRlZCBmcm9tIFwicmF5Y2FzdC50ZW1wbGF0ZS5qc1wiLiAqL1xuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuZnVuY3Rpb24gcmF5Y2FzdCggYnZoLCByb290LCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBpbnRlcnNlY3RzLCBuZWFyLCBmYXIgKSB7XG5cblx0QnVmZmVyU3RhY2suc2V0QnVmZmVyKCBidmguX3Jvb3RzWyByb290IF0gKTtcblx0aWYgKCBpbnRlcnNlY3RzTm9kZUJvdW5kcyggMCwgQnVmZmVyU3RhY2suZmxvYXQzMkFycmF5LCByYXksIG5lYXIsIGZhciApICkge1xuXG5cdFx0X3JheWNhc3QoIDAsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgaW50ZXJzZWN0cywgbmVhciwgZmFyICk7XG5cblx0fVxuXG5cdEJ1ZmZlclN0YWNrLmNsZWFyQnVmZmVyKCk7XG5cbn1cblxuZnVuY3Rpb24gX3JheWNhc3QoIG5vZGVJbmRleDMyLCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIGludGVyc2VjdHMsIG5lYXIsIGZhciApIHtcblxuXHRjb25zdCB7IGZsb2F0MzJBcnJheSwgdWludDE2QXJyYXksIHVpbnQzMkFycmF5IH0gPSBCdWZmZXJTdGFjaztcblx0Y29uc3Qgbm9kZUluZGV4MTYgPSBub2RlSW5kZXgzMiAqIDI7XG5cdGNvbnN0IGlzTGVhZiA9IElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXHRpZiAoIGlzTGVhZiApIHtcblxuXHRcdGNvbnN0IG9mZnNldCA9IE9GRlNFVCggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cdFx0Y29uc3QgY291bnQgPSBDT1VOVCggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cblxuXHRcdGludGVyc2VjdFRyaXMoIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgb2Zmc2V0LCBjb3VudCwgaW50ZXJzZWN0cywgbmVhciwgZmFyICk7XG5cblxuXHR9IGVsc2Uge1xuXG5cdFx0Y29uc3QgbGVmdEluZGV4ID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXHRcdGlmICggaW50ZXJzZWN0c05vZGVCb3VuZHMoIGxlZnRJbmRleCwgZmxvYXQzMkFycmF5LCByYXksIG5lYXIsIGZhciApICkge1xuXG5cdFx0XHRfcmF5Y2FzdCggbGVmdEluZGV4LCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIGludGVyc2VjdHMsIG5lYXIsIGZhciApO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgcmlnaHRJbmRleCA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGlmICggaW50ZXJzZWN0c05vZGVCb3VuZHMoIHJpZ2h0SW5kZXgsIGZsb2F0MzJBcnJheSwgcmF5LCBuZWFyLCBmYXIgKSApIHtcblxuXHRcdFx0X3JheWNhc3QoIHJpZ2h0SW5kZXgsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgaW50ZXJzZWN0cywgbmVhciwgZmFyICk7XG5cblx0XHR9XG5cblx0fVxuXG59XG5cbmV4cG9ydCB7IHJheWNhc3QgfTtcbiIsICJpbXBvcnQgeyBJU19MRUFGLCBPRkZTRVQsIENPVU5ULCBTUExJVF9BWElTLCBMRUZUX05PREUsIFJJR0hUX05PREUgfSBmcm9tICcuLi91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMnO1xuaW1wb3J0IHsgQnVmZmVyU3RhY2sgfSBmcm9tICcuLi91dGlscy9CdWZmZXJTdGFjay5qcyc7XG5pbXBvcnQgeyBpbnRlcnNlY3RzTm9kZUJvdW5kcyB9IGZyb20gJy4uL3V0aWxzL2ludGVyc2VjdFV0aWxzLmpzJztcbmltcG9ydCB7IGludGVyc2VjdENsb3Nlc3RUcmkgfSBmcm9tICcuLi91dGlscy9pdGVyYXRpb25VdGlscy5nZW5lcmF0ZWQuanMnO1xuaW1wb3J0ICcuLi91dGlscy9pdGVyYXRpb25VdGlsc19pbmRpcmVjdC5nZW5lcmF0ZWQuanMnO1xuXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJyYXljYXN0Rmlyc3QudGVtcGxhdGUuanNcIi4gKi9cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuY29uc3QgX3h5ekZpZWxkcyA9IFsgJ3gnLCAneScsICd6JyBdO1xuXG5mdW5jdGlvbiByYXljYXN0Rmlyc3QoIGJ2aCwgcm9vdCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgbmVhciwgZmFyICkge1xuXG5cdEJ1ZmZlclN0YWNrLnNldEJ1ZmZlciggYnZoLl9yb290c1sgcm9vdCBdICk7XG5cblx0bGV0IHJlc3VsdCA9IG51bGw7XG5cdGlmICggaW50ZXJzZWN0c05vZGVCb3VuZHMoIDAsIEJ1ZmZlclN0YWNrLmZsb2F0MzJBcnJheSwgcmF5LCBuZWFyLCBmYXIgKSApIHtcblxuXHRcdHJlc3VsdCA9IF9yYXljYXN0Rmlyc3QoIDAsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgbmVhciwgZmFyICk7XG5cblx0fVxuXG5cdEJ1ZmZlclN0YWNrLmNsZWFyQnVmZmVyKCk7XG5cblx0cmV0dXJuIHJlc3VsdDtcblxufVxuXG5mdW5jdGlvbiBfcmF5Y2FzdEZpcnN0KCBub2RlSW5kZXgzMiwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBuZWFyLCBmYXIgKSB7XG5cblx0Y29uc3QgeyBmbG9hdDMyQXJyYXksIHVpbnQxNkFycmF5LCB1aW50MzJBcnJheSB9ID0gQnVmZmVyU3RhY2s7XG5cdGxldCBub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblxuXHRjb25zdCBpc0xlYWYgPSBJU19MRUFGKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblx0aWYgKCBpc0xlYWYgKSB7XG5cblx0XHRjb25zdCBvZmZzZXQgPSBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGNvbnN0IGNvdW50ID0gQ09VTlQoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXG5cblx0XHQvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgbm8tdW5yZWFjaGFibGVcblx0XHRyZXR1cm4gaW50ZXJzZWN0Q2xvc2VzdFRyaSggYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBvZmZzZXQsIGNvdW50LCBuZWFyLCBmYXIgKTtcblxuXG5cdH0gZWxzZSB7XG5cblx0XHQvLyBjb25zaWRlciB0aGUgcG9zaXRpb24gb2YgdGhlIHNwbGl0IHBsYW5lIHdpdGggcmVzcGVjdCB0byB0aGUgb25jb21pbmcgcmF5OyB3aGljaGV2ZXIgZGlyZWN0aW9uXG5cdFx0Ly8gdGhlIHJheSBpcyBjb21pbmcgZnJvbSwgbG9vayBmb3IgYW4gaW50ZXJzZWN0aW9uIGFtb25nIHRoYXQgc2lkZSBvZiB0aGUgdHJlZSBmaXJzdFxuXHRcdGNvbnN0IHNwbGl0QXhpcyA9IFNQTElUX0FYSVMoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGNvbnN0IHh5ekF4aXMgPSBfeHl6RmllbGRzWyBzcGxpdEF4aXMgXTtcblx0XHRjb25zdCByYXlEaXIgPSByYXkuZGlyZWN0aW9uWyB4eXpBeGlzIF07XG5cdFx0Y29uc3QgbGVmdFRvUmlnaHQgPSByYXlEaXIgPj0gMDtcblxuXHRcdC8vIGMxIGlzIHRoZSBjaGlsZCB0byBjaGVjayBmaXJzdFxuXHRcdGxldCBjMSwgYzI7XG5cdFx0aWYgKCBsZWZ0VG9SaWdodCApIHtcblxuXHRcdFx0YzEgPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0XHRjMiA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0YzEgPSBSSUdIVF9OT0RFKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRcdGMyID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgYzFJbnRlcnNlY3Rpb24gPSBpbnRlcnNlY3RzTm9kZUJvdW5kcyggYzEsIGZsb2F0MzJBcnJheSwgcmF5LCBuZWFyLCBmYXIgKTtcblx0XHRjb25zdCBjMVJlc3VsdCA9IGMxSW50ZXJzZWN0aW9uID8gX3JheWNhc3RGaXJzdCggYzEsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgbmVhciwgZmFyICkgOiBudWxsO1xuXG5cdFx0Ly8gaWYgd2UgZ290IGFuIGludGVyc2VjdGlvbiBpbiB0aGUgZmlyc3Qgbm9kZSBhbmQgaXQncyBjbG9zZXIgdGhhbiB0aGUgc2Vjb25kIG5vZGUncyBib3VuZGluZ1xuXHRcdC8vIGJveCwgd2UgZG9uJ3QgbmVlZCB0byBjb25zaWRlciB0aGUgc2Vjb25kIG5vZGUgYmVjYXVzZSBpdCBjb3VsZG4ndCBwb3NzaWJseSBiZSBhIGJldHRlciByZXN1bHRcblx0XHRpZiAoIGMxUmVzdWx0ICkge1xuXG5cdFx0XHQvLyBjaGVjayBpZiB0aGUgcG9pbnQgaXMgd2l0aGluIHRoZSBzZWNvbmQgYm91bmRzXG5cdFx0XHQvLyBcInBvaW50XCIgaXMgaW4gdGhlIGxvY2FsIGZyYW1lIG9mIHRoZSBidmhcblx0XHRcdGNvbnN0IHBvaW50ID0gYzFSZXN1bHQucG9pbnRbIHh5ekF4aXMgXTtcblx0XHRcdGNvbnN0IGlzT3V0c2lkZSA9IGxlZnRUb1JpZ2h0ID9cblx0XHRcdFx0cG9pbnQgPD0gZmxvYXQzMkFycmF5WyBjMiArIHNwbGl0QXhpcyBdIDogLy8gbWluIGJvdW5kaW5nIGRhdGFcblx0XHRcdFx0cG9pbnQgPj0gZmxvYXQzMkFycmF5WyBjMiArIHNwbGl0QXhpcyArIDMgXTsgLy8gbWF4IGJvdW5kaW5nIGRhdGFcblxuXHRcdFx0aWYgKCBpc091dHNpZGUgKSB7XG5cblx0XHRcdFx0cmV0dXJuIGMxUmVzdWx0O1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHQvLyBlaXRoZXIgdGhlcmUgd2FzIG5vIGludGVyc2VjdGlvbiBpbiB0aGUgZmlyc3Qgbm9kZSwgb3IgdGhlcmUgY291bGQgc3RpbGwgYmUgYSBjbG9zZXJcblx0XHQvLyBpbnRlcnNlY3Rpb24gaW4gdGhlIHNlY29uZCwgc28gY2hlY2sgdGhlIHNlY29uZCBub2RlIGFuZCB0aGVuIHRha2UgdGhlIGJldHRlciBvZiB0aGUgdHdvXG5cdFx0Y29uc3QgYzJJbnRlcnNlY3Rpb24gPSBpbnRlcnNlY3RzTm9kZUJvdW5kcyggYzIsIGZsb2F0MzJBcnJheSwgcmF5LCBuZWFyLCBmYXIgKTtcblx0XHRjb25zdCBjMlJlc3VsdCA9IGMySW50ZXJzZWN0aW9uID8gX3JheWNhc3RGaXJzdCggYzIsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgbmVhciwgZmFyICkgOiBudWxsO1xuXG5cdFx0aWYgKCBjMVJlc3VsdCAmJiBjMlJlc3VsdCApIHtcblxuXHRcdFx0cmV0dXJuIGMxUmVzdWx0LmRpc3RhbmNlIDw9IGMyUmVzdWx0LmRpc3RhbmNlID8gYzFSZXN1bHQgOiBjMlJlc3VsdDtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdHJldHVybiBjMVJlc3VsdCB8fCBjMlJlc3VsdCB8fCBudWxsO1xuXG5cdFx0fVxuXG5cdH1cblxufVxuXG5leHBvcnQgeyByYXljYXN0Rmlyc3QgfTtcbiIsICJpbXBvcnQgeyBCb3gzLCBNYXRyaXg0IH0gZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgT3JpZW50ZWRCb3ggfSBmcm9tICcuLi8uLi9tYXRoL09yaWVudGVkQm94LmpzJztcbmltcG9ydCB7IEV4dGVuZGVkVHJpYW5nbGUgfSBmcm9tICcuLi8uLi9tYXRoL0V4dGVuZGVkVHJpYW5nbGUuanMnO1xuaW1wb3J0IHsgc2V0VHJpYW5nbGUgfSBmcm9tICcuLi8uLi91dGlscy9UcmlhbmdsZVV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBhcnJheVRvQm94IH0gZnJvbSAnLi4vLi4vdXRpbHMvQXJyYXlCb3hVdGlsaXRpZXMuanMnO1xuaW1wb3J0IHsgSVNfTEVBRiwgT0ZGU0VULCBDT1VOVCwgQk9VTkRJTkdfREFUQV9JTkRFWCwgTEVGVF9OT0RFLCBSSUdIVF9OT0RFIH0gZnJvbSAnLi4vdXRpbHMvbm9kZUJ1ZmZlclV0aWxzLmpzJztcbmltcG9ydCB7IEJ1ZmZlclN0YWNrIH0gZnJvbSAnLi4vdXRpbHMvQnVmZmVyU3RhY2suanMnO1xuaW1wb3J0IHsgZ2V0VHJpQ291bnQgfSBmcm9tICcuLi9idWlsZC9nZW9tZXRyeVV0aWxzLmpzJztcblxuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuLyogVGhpcyBmaWxlIGlzIGdlbmVyYXRlZCBmcm9tIFwiaW50ZXJzZWN0c0dlb21ldHJ5LnRlbXBsYXRlLmpzXCIuICovXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBlc2xpbnQtZGlzYWJsZSBpbmRlbnQgKi9cblxuY29uc3QgYm91bmRpbmdCb3ggPSAvKiBAX19QVVJFX18gKi8gbmV3IEJveDMoKTtcbmNvbnN0IHRyaWFuZ2xlID0gLyogQF9fUFVSRV9fICovIG5ldyBFeHRlbmRlZFRyaWFuZ2xlKCk7XG5jb25zdCB0cmlhbmdsZTIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEV4dGVuZGVkVHJpYW5nbGUoKTtcbmNvbnN0IGludmVydGVkTWF0ID0gLyogQF9fUFVSRV9fICovIG5ldyBNYXRyaXg0KCk7XG5cbmNvbnN0IG9iYiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgT3JpZW50ZWRCb3goKTtcbmNvbnN0IG9iYjIgPSAvKiBAX19QVVJFX18gKi8gbmV3IE9yaWVudGVkQm94KCk7XG5cbmZ1bmN0aW9uIGludGVyc2VjdHNHZW9tZXRyeSggYnZoLCByb290LCBvdGhlckdlb21ldHJ5LCBnZW9tZXRyeVRvQnZoICkge1xuXG5cdEJ1ZmZlclN0YWNrLnNldEJ1ZmZlciggYnZoLl9yb290c1sgcm9vdCBdICk7XG5cdGNvbnN0IHJlc3VsdCA9IF9pbnRlcnNlY3RzR2VvbWV0cnkoIDAsIGJ2aCwgb3RoZXJHZW9tZXRyeSwgZ2VvbWV0cnlUb0J2aCApO1xuXHRCdWZmZXJTdGFjay5jbGVhckJ1ZmZlcigpO1xuXG5cdHJldHVybiByZXN1bHQ7XG5cbn1cblxuZnVuY3Rpb24gX2ludGVyc2VjdHNHZW9tZXRyeSggbm9kZUluZGV4MzIsIGJ2aCwgb3RoZXJHZW9tZXRyeSwgZ2VvbWV0cnlUb0J2aCwgY2FjaGVkT2JiID0gbnVsbCApIHtcblxuXHRjb25zdCB7IGZsb2F0MzJBcnJheSwgdWludDE2QXJyYXksIHVpbnQzMkFycmF5IH0gPSBCdWZmZXJTdGFjaztcblx0bGV0IG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXG5cdGlmICggY2FjaGVkT2JiID09PSBudWxsICkge1xuXG5cdFx0aWYgKCAhIG90aGVyR2VvbWV0cnkuYm91bmRpbmdCb3ggKSB7XG5cblx0XHRcdG90aGVyR2VvbWV0cnkuY29tcHV0ZUJvdW5kaW5nQm94KCk7XG5cblx0XHR9XG5cblx0XHRvYmIuc2V0KCBvdGhlckdlb21ldHJ5LmJvdW5kaW5nQm94Lm1pbiwgb3RoZXJHZW9tZXRyeS5ib3VuZGluZ0JveC5tYXgsIGdlb21ldHJ5VG9CdmggKTtcblx0XHRjYWNoZWRPYmIgPSBvYmI7XG5cblx0fVxuXG5cdGNvbnN0IGlzTGVhZiA9IElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXHRpZiAoIGlzTGVhZiApIHtcblxuXHRcdGNvbnN0IHRoaXNHZW9tZXRyeSA9IGJ2aC5nZW9tZXRyeTtcblx0XHRjb25zdCB0aGlzSW5kZXggPSB0aGlzR2VvbWV0cnkuaW5kZXg7XG5cdFx0Y29uc3QgdGhpc1BvcyA9IHRoaXNHZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXG5cdFx0Y29uc3Qgb3RoZXJJbmRleCA9IG90aGVyR2VvbWV0cnkuaW5kZXg7XG5cdFx0Y29uc3Qgb3RoZXJQb3MgPSBvdGhlckdlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb247XG5cblx0XHRjb25zdCBvZmZzZXQgPSBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGNvbnN0IGNvdW50ID0gQ09VTlQoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXG5cdFx0Ly8gZ2V0IHRoZSBpbnZlcnNlIG9mIHRoZSBnZW9tZXRyeSBtYXRyaXggc28gd2UgY2FuIHRyYW5zZm9ybSBvdXIgdHJpYW5nbGVzIGludG8gdGhlXG5cdFx0Ly8gZ2VvbWV0cnkgc3BhY2Ugd2UncmUgdHJ5aW5nIHRvIHRlc3QuIFdlIGFzc3VtZSB0aGVyZSBhcmUgZmV3ZXIgdHJpYW5nbGVzIGJlaW5nIGNoZWNrZWRcblx0XHQvLyBoZXJlLlxuXHRcdGludmVydGVkTWF0LmNvcHkoIGdlb21ldHJ5VG9CdmggKS5pbnZlcnQoKTtcblxuXHRcdGlmICggb3RoZXJHZW9tZXRyeS5ib3VuZHNUcmVlICkge1xuXG5cdFx0XHQvLyBpZiB0aGVyZSdzIGEgYm91bmRzIHRyZWVcblx0XHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIG5vZGVJbmRleDMyICksIGZsb2F0MzJBcnJheSwgb2JiMiApO1xuXHRcdFx0b2JiMi5tYXRyaXguY29weSggaW52ZXJ0ZWRNYXQgKTtcblx0XHRcdG9iYjIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHQvLyBUT0RPOiB1c2UgYSB0cmlhbmdsZSBpdGVyYXRpb24gZnVuY3Rpb24gaGVyZVxuXHRcdFx0Y29uc3QgcmVzID0gb3RoZXJHZW9tZXRyeS5ib3VuZHNUcmVlLnNoYXBlY2FzdCgge1xuXG5cdFx0XHRcdGludGVyc2VjdHNCb3VuZHM6IGJveCA9PiBvYmIyLmludGVyc2VjdHNCb3goIGJveCApLFxuXG5cdFx0XHRcdGludGVyc2VjdHNUcmlhbmdsZTogdHJpID0+IHtcblxuXHRcdFx0XHRcdHRyaS5hLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdHRyaS5iLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdHRyaS5jLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdHRyaS5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblxuXHRcdFx0XHRcdGZvciAoIGxldCBpID0gb2Zmc2V0ICogMywgbCA9ICggY291bnQgKyBvZmZzZXQgKSAqIDM7IGkgPCBsOyBpICs9IDMgKSB7XG5cblx0XHRcdFx0XHRcdC8vIHRoaXMgdHJpYW5nbGUgbmVlZHMgdG8gYmUgdHJhbnNmb3JtZWQgaW50byB0aGUgY3VycmVudCBCVkggY29vcmRpbmF0ZSBmcmFtZVxuXHRcdFx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlMiwgaSwgdGhpc0luZGV4LCB0aGlzUG9zICk7XG5cdFx0XHRcdFx0XHR0cmlhbmdsZTIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXHRcdFx0XHRcdFx0aWYgKCB0cmkuaW50ZXJzZWN0c1RyaWFuZ2xlKCB0cmlhbmdsZTIgKSApIHtcblxuXHRcdFx0XHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0fVxuXG5cblx0XHRcdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9ICk7XG5cblx0XHRcdHJldHVybiByZXM7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHQvLyBpZiB3ZSdyZSBqdXN0IGRlYWxpbmcgd2l0aCByYXcgZ2VvbWV0cnlcblx0XHRcdGNvbnN0IG90aGVyVHJpYW5nbGVDb3VudCA9IGdldFRyaUNvdW50KCBvdGhlckdlb21ldHJ5ICk7XG5cblxuXHRcdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQgKiAzLCBsID0gKCBjb3VudCArIG9mZnNldCApICogMzsgaSA8IGw7IGkgKz0gMyApIHtcblxuXHRcdFx0XHQvLyB0aGlzIHRyaWFuZ2xlIG5lZWRzIHRvIGJlIHRyYW5zZm9ybWVkIGludG8gdGhlIGN1cnJlbnQgQlZIIGNvb3JkaW5hdGUgZnJhbWVcblx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlLCBpLCB0aGlzSW5kZXgsIHRoaXNQb3MgKTtcblxuXG5cdFx0XHRcdHRyaWFuZ2xlLmEuYXBwbHlNYXRyaXg0KCBpbnZlcnRlZE1hdCApO1xuXHRcdFx0XHR0cmlhbmdsZS5iLmFwcGx5TWF0cml4NCggaW52ZXJ0ZWRNYXQgKTtcblx0XHRcdFx0dHJpYW5nbGUuYy5hcHBseU1hdHJpeDQoIGludmVydGVkTWF0ICk7XG5cdFx0XHRcdHRyaWFuZ2xlLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRmb3IgKCBsZXQgaTIgPSAwLCBsMiA9IG90aGVyVHJpYW5nbGVDb3VudCAqIDM7IGkyIDwgbDI7IGkyICs9IDMgKSB7XG5cblx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCBpMiwgb3RoZXJJbmRleCwgb3RoZXJQb3MgKTtcblx0XHRcdFx0XHR0cmlhbmdsZTIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0aWYgKCB0cmlhbmdsZS5pbnRlcnNlY3RzVHJpYW5nbGUoIHRyaWFuZ2xlMiApICkge1xuXG5cdFx0XHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHR9XG5cblxuXHRcdFx0fVxuXG5cblx0XHR9XG5cblx0fSBlbHNlIHtcblxuXHRcdGNvbnN0IGxlZnQgPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0Y29uc3QgcmlnaHQgPSBSSUdIVF9OT0RFKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblxuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGxlZnQgKSwgZmxvYXQzMkFycmF5LCBib3VuZGluZ0JveCApO1xuXHRcdGNvbnN0IGxlZnRJbnRlcnNlY3Rpb24gPVxuXHRcdFx0Y2FjaGVkT2JiLmludGVyc2VjdHNCb3goIGJvdW5kaW5nQm94ICkgJiZcblx0XHRcdF9pbnRlcnNlY3RzR2VvbWV0cnkoIGxlZnQsIGJ2aCwgb3RoZXJHZW9tZXRyeSwgZ2VvbWV0cnlUb0J2aCwgY2FjaGVkT2JiICk7XG5cblx0XHRpZiAoIGxlZnRJbnRlcnNlY3Rpb24gKSByZXR1cm4gdHJ1ZTtcblxuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIHJpZ2h0ICksIGZsb2F0MzJBcnJheSwgYm91bmRpbmdCb3ggKTtcblx0XHRjb25zdCByaWdodEludGVyc2VjdGlvbiA9XG5cdFx0XHRjYWNoZWRPYmIuaW50ZXJzZWN0c0JveCggYm91bmRpbmdCb3ggKSAmJlxuXHRcdFx0X2ludGVyc2VjdHNHZW9tZXRyeSggcmlnaHQsIGJ2aCwgb3RoZXJHZW9tZXRyeSwgZ2VvbWV0cnlUb0J2aCwgY2FjaGVkT2JiICk7XG5cblx0XHRpZiAoIHJpZ2h0SW50ZXJzZWN0aW9uICkgcmV0dXJuIHRydWU7XG5cblx0XHRyZXR1cm4gZmFsc2U7XG5cblx0fVxuXG59XG5cbmV4cG9ydCB7IGludGVyc2VjdHNHZW9tZXRyeSB9O1xuIiwgImltcG9ydCB7IE1hdHJpeDQsIFZlY3RvcjMgfSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBPcmllbnRlZEJveCB9IGZyb20gJy4uLy4uL21hdGgvT3JpZW50ZWRCb3guanMnO1xuaW1wb3J0IHsgc2V0VHJpYW5nbGUgfSBmcm9tICcuLi8uLi91dGlscy9UcmlhbmdsZVV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBnZXRUcmlDb3VudCB9IGZyb20gJy4uL2J1aWxkL2dlb21ldHJ5VXRpbHMuanMnO1xuaW1wb3J0IHsgRXh0ZW5kZWRUcmlhbmdsZVBvb2wgfSBmcm9tICcuLi8uLi91dGlscy9FeHRlbmRlZFRyaWFuZ2xlUG9vbC5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJjbG9zZXN0UG9pbnRUb0dlb21ldHJ5LnRlbXBsYXRlLmpzXCIuICovXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG5jb25zdCB0ZW1wTWF0cml4ID0gLyogQF9fUFVSRV9fICovIG5ldyBNYXRyaXg0KCk7XG5jb25zdCBvYmIgPSAvKiBAX19QVVJFX18gKi8gbmV3IE9yaWVudGVkQm94KCk7XG5jb25zdCBvYmIyID0gLyogQF9fUFVSRV9fICovIG5ldyBPcmllbnRlZEJveCgpO1xuY29uc3QgdGVtcDEgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IHRlbXAyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCB0ZW1wMyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuY29uc3QgdGVtcDQgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblxuZnVuY3Rpb24gY2xvc2VzdFBvaW50VG9HZW9tZXRyeShcblx0YnZoLFxuXHRvdGhlckdlb21ldHJ5LFxuXHRnZW9tZXRyeVRvQnZoLFxuXHR0YXJnZXQxID0geyB9LFxuXHR0YXJnZXQyID0geyB9LFxuXHRtaW5UaHJlc2hvbGQgPSAwLFxuXHRtYXhUaHJlc2hvbGQgPSBJbmZpbml0eSxcbikge1xuXG5cdGlmICggISBvdGhlckdlb21ldHJ5LmJvdW5kaW5nQm94ICkge1xuXG5cdFx0b3RoZXJHZW9tZXRyeS5jb21wdXRlQm91bmRpbmdCb3goKTtcblxuXHR9XG5cblx0b2JiLnNldCggb3RoZXJHZW9tZXRyeS5ib3VuZGluZ0JveC5taW4sIG90aGVyR2VvbWV0cnkuYm91bmRpbmdCb3gubWF4LCBnZW9tZXRyeVRvQnZoICk7XG5cdG9iYi5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0Y29uc3QgZ2VvbWV0cnkgPSBidmguZ2VvbWV0cnk7XG5cdGNvbnN0IHBvcyA9IGdlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb247XG5cdGNvbnN0IGluZGV4ID0gZ2VvbWV0cnkuaW5kZXg7XG5cdGNvbnN0IG90aGVyUG9zID0gb3RoZXJHZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXHRjb25zdCBvdGhlckluZGV4ID0gb3RoZXJHZW9tZXRyeS5pbmRleDtcblx0Y29uc3QgdHJpYW5nbGUgPSBFeHRlbmRlZFRyaWFuZ2xlUG9vbC5nZXRQcmltaXRpdmUoKTtcblx0Y29uc3QgdHJpYW5nbGUyID0gRXh0ZW5kZWRUcmlhbmdsZVBvb2wuZ2V0UHJpbWl0aXZlKCk7XG5cblx0bGV0IHRlbXBUYXJnZXQxID0gdGVtcDE7XG5cdGxldCB0ZW1wVGFyZ2V0RGVzdDEgPSB0ZW1wMjtcblx0bGV0IHRlbXBUYXJnZXQyID0gbnVsbDtcblx0bGV0IHRlbXBUYXJnZXREZXN0MiA9IG51bGw7XG5cblx0aWYgKCB0YXJnZXQyICkge1xuXG5cdFx0dGVtcFRhcmdldDIgPSB0ZW1wMztcblx0XHR0ZW1wVGFyZ2V0RGVzdDIgPSB0ZW1wNDtcblxuXHR9XG5cblx0bGV0IGNsb3Nlc3REaXN0YW5jZSA9IEluZmluaXR5O1xuXHRsZXQgY2xvc2VzdERpc3RhbmNlVHJpSW5kZXggPSBudWxsO1xuXHRsZXQgY2xvc2VzdERpc3RhbmNlT3RoZXJUcmlJbmRleCA9IG51bGw7XG5cdHRlbXBNYXRyaXguY29weSggZ2VvbWV0cnlUb0J2aCApLmludmVydCgpO1xuXHRvYmIyLm1hdHJpeC5jb3B5KCB0ZW1wTWF0cml4ICk7XG5cdGJ2aC5zaGFwZWNhc3QoXG5cdFx0e1xuXG5cdFx0XHRib3VuZHNUcmF2ZXJzZU9yZGVyOiBib3ggPT4ge1xuXG5cdFx0XHRcdHJldHVybiBvYmIuZGlzdGFuY2VUb0JveCggYm94ICk7XG5cblx0XHRcdH0sXG5cblx0XHRcdGludGVyc2VjdHNCb3VuZHM6ICggYm94LCBpc0xlYWYsIHNjb3JlICkgPT4ge1xuXG5cdFx0XHRcdGlmICggc2NvcmUgPCBjbG9zZXN0RGlzdGFuY2UgJiYgc2NvcmUgPCBtYXhUaHJlc2hvbGQgKSB7XG5cblx0XHRcdFx0XHQvLyBpZiB3ZSBrbm93IHRoZSB0cmlhbmdsZXMgb2YgdGhpcyBib3VuZHMgd2lsbCBiZSBpbnRlcnNlY3RlZCBuZXh0IHRoZW5cblx0XHRcdFx0XHQvLyBzYXZlIHRoZSBib3VuZHMgdG8gdXNlIGR1cmluZyB0cmlhbmdsZSBjaGVja3MuXG5cdFx0XHRcdFx0aWYgKCBpc0xlYWYgKSB7XG5cblx0XHRcdFx0XHRcdG9iYjIubWluLmNvcHkoIGJveC5taW4gKTtcblx0XHRcdFx0XHRcdG9iYjIubWF4LmNvcHkoIGJveC5tYXggKTtcblx0XHRcdFx0XHRcdG9iYjIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdFx0fSxcblxuXHRcdFx0aW50ZXJzZWN0c1JhbmdlOiAoIG9mZnNldCwgY291bnQgKSA9PiB7XG5cblx0XHRcdFx0aWYgKCBvdGhlckdlb21ldHJ5LmJvdW5kc1RyZWUgKSB7XG5cblx0XHRcdFx0XHQvLyBpZiB0aGUgb3RoZXIgZ2VvbWV0cnkgaGFzIGEgYnZoIHRoZW4gdXNlIHRoZSBhY2NlbGVyYXRlZCBwYXRoIHdoZXJlIHdlIHVzZSBzaGFwZWNhc3QgdG8gZmluZFxuXHRcdFx0XHRcdC8vIHRoZSBjbG9zZXN0IGJvdW5kcyBpbiB0aGUgb3RoZXIgZ2VvbWV0cnkgdG8gY2hlY2suXG5cdFx0XHRcdFx0Y29uc3Qgb3RoZXJCdmggPSBvdGhlckdlb21ldHJ5LmJvdW5kc1RyZWU7XG5cdFx0XHRcdFx0cmV0dXJuIG90aGVyQnZoLnNoYXBlY2FzdCgge1xuXHRcdFx0XHRcdFx0Ym91bmRzVHJhdmVyc2VPcmRlcjogYm94ID0+IHtcblxuXHRcdFx0XHRcdFx0XHRyZXR1cm4gb2JiMi5kaXN0YW5jZVRvQm94KCBib3ggKTtcblxuXHRcdFx0XHRcdFx0fSxcblxuXHRcdFx0XHRcdFx0aW50ZXJzZWN0c0JvdW5kczogKCBib3gsIGlzTGVhZiwgc2NvcmUgKSA9PiB7XG5cblx0XHRcdFx0XHRcdFx0cmV0dXJuIHNjb3JlIDwgY2xvc2VzdERpc3RhbmNlICYmIHNjb3JlIDwgbWF4VGhyZXNob2xkO1xuXG5cdFx0XHRcdFx0XHR9LFxuXG5cdFx0XHRcdFx0XHRpbnRlcnNlY3RzUmFuZ2U6ICggb3RoZXJPZmZzZXQsIG90aGVyQ291bnQgKSA9PiB7XG5cblx0XHRcdFx0XHRcdFx0Zm9yICggbGV0IGkyID0gb3RoZXJPZmZzZXQsIGwyID0gb3RoZXJPZmZzZXQgKyBvdGhlckNvdW50OyBpMiA8IGwyOyBpMiArKyApIHtcblxuXG5cdFx0XHRcdFx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlMiwgMyAqIGkyLCBvdGhlckluZGV4LCBvdGhlclBvcyApO1xuXG5cdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUyLmEuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUyLmIuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUyLmMuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRcdFx0XHRcdGZvciAoIGxldCBpID0gb2Zmc2V0LCBsID0gb2Zmc2V0ICsgY291bnQ7IGkgPCBsOyBpICsrICkge1xuXG5cblx0XHRcdFx0XHRcdFx0XHRcdHNldFRyaWFuZ2xlKCB0cmlhbmdsZSwgMyAqIGksIGluZGV4LCBwb3MgKTtcblxuXHRcdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRjb25zdCBkaXN0ID0gdHJpYW5nbGUuZGlzdGFuY2VUb1RyaWFuZ2xlKCB0cmlhbmdsZTIsIHRlbXBUYXJnZXQxLCB0ZW1wVGFyZ2V0MiApO1xuXHRcdFx0XHRcdFx0XHRcdFx0aWYgKCBkaXN0IDwgY2xvc2VzdERpc3RhbmNlICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdHRlbXBUYXJnZXREZXN0MS5jb3B5KCB0ZW1wVGFyZ2V0MSApO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdGlmICggdGVtcFRhcmdldERlc3QyICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdFx0dGVtcFRhcmdldERlc3QyLmNvcHkoIHRlbXBUYXJnZXQyICk7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdGNsb3Nlc3REaXN0YW5jZSA9IGRpc3Q7XG5cdFx0XHRcdFx0XHRcdFx0XHRcdGNsb3Nlc3REaXN0YW5jZVRyaUluZGV4ID0gaTtcblx0XHRcdFx0XHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlT3RoZXJUcmlJbmRleCA9IGkyO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0XHRcdC8vIHN0b3AgdHJhdmVyc2FsIGlmIHdlIGZpbmQgYSBwb2ludCB0aGF0J3MgdW5kZXIgdGhlIGdpdmVuIHRocmVzaG9sZFxuXHRcdFx0XHRcdFx0XHRcdFx0aWYgKCBkaXN0IDwgbWluVGhyZXNob2xkICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0XHR9LFxuXHRcdFx0XHRcdH0gKTtcblxuXHRcdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdFx0Ly8gSWYgbm8gYm91bmRzIHRyZWUgdGhlbiB3ZSdsbCBqdXN0IGNoZWNrIGV2ZXJ5IHRyaWFuZ2xlLlxuXHRcdFx0XHRcdGNvbnN0IHRyaUNvdW50ID0gZ2V0VHJpQ291bnQoIG90aGVyR2VvbWV0cnkgKTtcblx0XHRcdFx0XHRmb3IgKCBsZXQgaTIgPSAwLCBsMiA9IHRyaUNvdW50OyBpMiA8IGwyOyBpMiArKyApIHtcblxuXHRcdFx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlMiwgMyAqIGkyLCBvdGhlckluZGV4LCBvdGhlclBvcyApO1xuXHRcdFx0XHRcdFx0dHJpYW5nbGUyLmEuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHR0cmlhbmdsZTIuYi5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdHRyaWFuZ2xlMi5jLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdFx0dHJpYW5nbGUyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRcdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGw7IGkgKysgKSB7XG5cblxuXHRcdFx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUsIDMgKiBpLCBpbmRleCwgcG9zICk7XG5cblx0XHRcdFx0XHRcdFx0dHJpYW5nbGUubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0XHRcdGNvbnN0IGRpc3QgPSB0cmlhbmdsZS5kaXN0YW5jZVRvVHJpYW5nbGUoIHRyaWFuZ2xlMiwgdGVtcFRhcmdldDEsIHRlbXBUYXJnZXQyICk7XG5cdFx0XHRcdFx0XHRcdGlmICggZGlzdCA8IGNsb3Nlc3REaXN0YW5jZSApIHtcblxuXHRcdFx0XHRcdFx0XHRcdHRlbXBUYXJnZXREZXN0MS5jb3B5KCB0ZW1wVGFyZ2V0MSApO1xuXG5cdFx0XHRcdFx0XHRcdFx0aWYgKCB0ZW1wVGFyZ2V0RGVzdDIgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRcdHRlbXBUYXJnZXREZXN0Mi5jb3B5KCB0ZW1wVGFyZ2V0MiApO1xuXG5cdFx0XHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlID0gZGlzdDtcblx0XHRcdFx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VUcmlJbmRleCA9IGk7XG5cdFx0XHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlT3RoZXJUcmlJbmRleCA9IGkyO1xuXG5cdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0XHQvLyBzdG9wIHRyYXZlcnNhbCBpZiB3ZSBmaW5kIGEgcG9pbnQgdGhhdCdzIHVuZGVyIHRoZSBnaXZlbiB0aHJlc2hvbGRcblx0XHRcdFx0XHRcdFx0aWYgKCBkaXN0IDwgbWluVGhyZXNob2xkICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9LFxuXG5cdFx0fVxuXG5cdCk7XG5cblx0RXh0ZW5kZWRUcmlhbmdsZVBvb2wucmVsZWFzZVByaW1pdGl2ZSggdHJpYW5nbGUgKTtcblx0RXh0ZW5kZWRUcmlhbmdsZVBvb2wucmVsZWFzZVByaW1pdGl2ZSggdHJpYW5nbGUyICk7XG5cblx0aWYgKCBjbG9zZXN0RGlzdGFuY2UgPT09IEluZmluaXR5ICkge1xuXG5cdFx0cmV0dXJuIG51bGw7XG5cblx0fVxuXG5cdGlmICggISB0YXJnZXQxLnBvaW50ICkge1xuXG5cdFx0dGFyZ2V0MS5wb2ludCA9IHRlbXBUYXJnZXREZXN0MS5jbG9uZSgpO1xuXG5cdH0gZWxzZSB7XG5cblx0XHR0YXJnZXQxLnBvaW50LmNvcHkoIHRlbXBUYXJnZXREZXN0MSApO1xuXG5cdH1cblxuXHR0YXJnZXQxLmRpc3RhbmNlID0gY2xvc2VzdERpc3RhbmNlLFxuXHR0YXJnZXQxLmZhY2VJbmRleCA9IGNsb3Nlc3REaXN0YW5jZVRyaUluZGV4O1xuXG5cdGlmICggdGFyZ2V0MiApIHtcblxuXHRcdGlmICggISB0YXJnZXQyLnBvaW50ICkgdGFyZ2V0Mi5wb2ludCA9IHRlbXBUYXJnZXREZXN0Mi5jbG9uZSgpO1xuXHRcdGVsc2UgdGFyZ2V0Mi5wb2ludC5jb3B5KCB0ZW1wVGFyZ2V0RGVzdDIgKTtcblx0XHR0YXJnZXQyLnBvaW50LmFwcGx5TWF0cml4NCggdGVtcE1hdHJpeCApO1xuXHRcdHRlbXBUYXJnZXREZXN0MS5hcHBseU1hdHJpeDQoIHRlbXBNYXRyaXggKTtcblx0XHR0YXJnZXQyLmRpc3RhbmNlID0gdGVtcFRhcmdldERlc3QxLnN1YiggdGFyZ2V0Mi5wb2ludCApLmxlbmd0aCgpO1xuXHRcdHRhcmdldDIuZmFjZUluZGV4ID0gY2xvc2VzdERpc3RhbmNlT3RoZXJUcmlJbmRleDtcblxuXHR9XG5cblx0cmV0dXJuIHRhcmdldDE7XG5cbn1cblxuZXhwb3J0IHsgY2xvc2VzdFBvaW50VG9HZW9tZXRyeSB9O1xuIiwgImltcG9ydCB7IFVJTlQzMl9QRVJfTk9ERSwgQllURVNfUEVSX05PREUgfSBmcm9tICcuLi9Db25zdGFudHMuanMnO1xuaW1wb3J0IHsgSVNfTEVBRiwgT0ZGU0VULCBDT1VOVCwgTEVGVF9OT0RFLCBSSUdIVF9OT0RFIH0gZnJvbSAnLi4vdXRpbHMvbm9kZUJ1ZmZlclV0aWxzLmpzJztcblxuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJyZWZpdC50ZW1wbGF0ZS5qc1wiLiAqL1xuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbmZ1bmN0aW9uIHJlZml0X2luZGlyZWN0KCBidmgsIG5vZGVJbmRpY2VzID0gbnVsbCApIHtcblxuXHRpZiAoIG5vZGVJbmRpY2VzICYmIEFycmF5LmlzQXJyYXkoIG5vZGVJbmRpY2VzICkgKSB7XG5cblx0XHRub2RlSW5kaWNlcyA9IG5ldyBTZXQoIG5vZGVJbmRpY2VzICk7XG5cblx0fVxuXG5cdGNvbnN0IGdlb21ldHJ5ID0gYnZoLmdlb21ldHJ5O1xuXHRjb25zdCBpbmRleEFyciA9IGdlb21ldHJ5LmluZGV4ID8gZ2VvbWV0cnkuaW5kZXguYXJyYXkgOiBudWxsO1xuXHRjb25zdCBwb3NBdHRyID0gZ2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblxuXHRsZXQgYnVmZmVyLCB1aW50MzJBcnJheSwgdWludDE2QXJyYXksIGZsb2F0MzJBcnJheTtcblx0bGV0IGJ5dGVPZmZzZXQgPSAwO1xuXHRjb25zdCByb290cyA9IGJ2aC5fcm9vdHM7XG5cdGZvciAoIGxldCBpID0gMCwgbCA9IHJvb3RzLmxlbmd0aDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRidWZmZXIgPSByb290c1sgaSBdO1xuXHRcdHVpbnQzMkFycmF5ID0gbmV3IFVpbnQzMkFycmF5KCBidWZmZXIgKTtcblx0XHR1aW50MTZBcnJheSA9IG5ldyBVaW50MTZBcnJheSggYnVmZmVyICk7XG5cdFx0ZmxvYXQzMkFycmF5ID0gbmV3IEZsb2F0MzJBcnJheSggYnVmZmVyICk7XG5cblx0XHRfdHJhdmVyc2UoIDAsIGJ5dGVPZmZzZXQgKTtcblx0XHRieXRlT2Zmc2V0ICs9IGJ1ZmZlci5ieXRlTGVuZ3RoO1xuXG5cdH1cblxuXHRmdW5jdGlvbiBfdHJhdmVyc2UoIG5vZGVJbmRleDMyLCBieXRlT2Zmc2V0LCBmb3JjZSA9IGZhbHNlICkge1xuXG5cdFx0Y29uc3Qgbm9kZUluZGV4MTYgPSBub2RlSW5kZXgzMiAqIDI7XG5cdFx0aWYgKCBJU19MRUFGKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKSApIHtcblxuXHRcdFx0Y29uc3Qgb2Zmc2V0ID0gT0ZGU0VUKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRcdGNvbnN0IGNvdW50ID0gQ09VTlQoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXG5cdFx0XHRsZXQgbWlueCA9IEluZmluaXR5O1xuXHRcdFx0bGV0IG1pbnkgPSBJbmZpbml0eTtcblx0XHRcdGxldCBtaW56ID0gSW5maW5pdHk7XG5cdFx0XHRsZXQgbWF4eCA9IC0gSW5maW5pdHk7XG5cdFx0XHRsZXQgbWF4eSA9IC0gSW5maW5pdHk7XG5cdFx0XHRsZXQgbWF4eiA9IC0gSW5maW5pdHk7XG5cblx0XHRcdGZvciAoIGxldCBpID0gb2Zmc2V0LCBsID0gb2Zmc2V0ICsgY291bnQ7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRcdGNvbnN0IHQgPSAzICogYnZoLnJlc29sdmVUcmlhbmdsZUluZGV4KCBpICk7XG5cdFx0XHRcdGZvciAoIGxldCBqID0gMDsgaiA8IDM7IGogKysgKSB7XG5cblx0XHRcdFx0XHRsZXQgaW5kZXggPSB0ICsgajtcblx0XHRcdFx0XHRpbmRleCA9IGluZGV4QXJyID8gaW5kZXhBcnJbIGluZGV4IF0gOiBpbmRleDtcblxuXHRcdFx0XHRcdGNvbnN0IHggPSBwb3NBdHRyLmdldFgoIGluZGV4ICk7XG5cdFx0XHRcdFx0Y29uc3QgeSA9IHBvc0F0dHIuZ2V0WSggaW5kZXggKTtcblx0XHRcdFx0XHRjb25zdCB6ID0gcG9zQXR0ci5nZXRaKCBpbmRleCApO1xuXG5cdFx0XHRcdFx0aWYgKCB4IDwgbWlueCApIG1pbnggPSB4O1xuXHRcdFx0XHRcdGlmICggeCA+IG1heHggKSBtYXh4ID0geDtcblxuXHRcdFx0XHRcdGlmICggeSA8IG1pbnkgKSBtaW55ID0geTtcblx0XHRcdFx0XHRpZiAoIHkgPiBtYXh5ICkgbWF4eSA9IHk7XG5cblx0XHRcdFx0XHRpZiAoIHogPCBtaW56ICkgbWlueiA9IHo7XG5cdFx0XHRcdFx0aWYgKCB6ID4gbWF4eiApIG1heHogPSB6O1xuXG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblxuXHRcdFx0aWYgKFxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgMCBdICE9PSBtaW54IHx8XG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAxIF0gIT09IG1pbnkgfHxcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDIgXSAhPT0gbWlueiB8fFxuXG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAzIF0gIT09IG1heHggfHxcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDQgXSAhPT0gbWF4eSB8fFxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgNSBdICE9PSBtYXh6XG5cdFx0XHQpIHtcblxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgMCBdID0gbWlueDtcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDEgXSA9IG1pbnk7XG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAyIF0gPSBtaW56O1xuXG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAzIF0gPSBtYXh4O1xuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgNCBdID0gbWF4eTtcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDUgXSA9IG1heHo7XG5cblx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0XHR9XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRjb25zdCBsZWZ0ID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXHRcdFx0Y29uc3QgcmlnaHQgPSBSSUdIVF9OT0RFKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblxuXHRcdFx0Ly8gdGhlIGlkZW50aWZ5aW5nIG5vZGUgaW5kaWNlcyBwcm92aWRlZCBieSB0aGUgc2hhcGVjYXN0IGZ1bmN0aW9uIGluY2x1ZGUgb2Zmc2V0cyBvZiBhbGxcblx0XHRcdC8vIHJvb3QgYnVmZmVycyB0byBndWFyYW50ZWUgdGhleSdyZSB1bmlxdWUgYmV0d2VlbiByb290cyBzbyBvZmZzZXQgbGVmdCBhbmQgcmlnaHQgaW5kaWNlcyBoZXJlLlxuXHRcdFx0bGV0IGZvcmNlQ2hpbGRyZW4gPSBmb3JjZTtcblx0XHRcdGxldCBpbmNsdWRlc0xlZnQgPSBmYWxzZTtcblx0XHRcdGxldCBpbmNsdWRlc1JpZ2h0ID0gZmFsc2U7XG5cblx0XHRcdGlmICggbm9kZUluZGljZXMgKSB7XG5cblx0XHRcdFx0Ly8gaWYgd2Ugc2VlIHRoYXQgbmVpdGhlciB0aGUgbGVmdCBvciByaWdodCBjaGlsZCBhcmUgaW5jbHVkZWQgaW4gdGhlIHNldCB0aGF0IG5lZWQgdG8gYmUgdXBkYXRlZFxuXHRcdFx0XHQvLyB0aGVuIHdlIGFzc3VtZSB0aGF0IGFsbCBjaGlsZHJlbiBuZWVkIHRvIGJlIHVwZGF0ZWQuXG5cdFx0XHRcdGlmICggISBmb3JjZUNoaWxkcmVuICkge1xuXG5cdFx0XHRcdFx0Y29uc3QgbGVmdE5vZGVJZCA9IGxlZnQgLyBVSU5UMzJfUEVSX05PREUgKyBieXRlT2Zmc2V0IC8gQllURVNfUEVSX05PREU7XG5cdFx0XHRcdFx0Y29uc3QgcmlnaHROb2RlSWQgPSByaWdodCAvIFVJTlQzMl9QRVJfTk9ERSArIGJ5dGVPZmZzZXQgLyBCWVRFU19QRVJfTk9ERTtcblx0XHRcdFx0XHRpbmNsdWRlc0xlZnQgPSBub2RlSW5kaWNlcy5oYXMoIGxlZnROb2RlSWQgKTtcblx0XHRcdFx0XHRpbmNsdWRlc1JpZ2h0ID0gbm9kZUluZGljZXMuaGFzKCByaWdodE5vZGVJZCApO1xuXHRcdFx0XHRcdGZvcmNlQ2hpbGRyZW4gPSAhIGluY2x1ZGVzTGVmdCAmJiAhIGluY2x1ZGVzUmlnaHQ7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdGluY2x1ZGVzTGVmdCA9IHRydWU7XG5cdFx0XHRcdGluY2x1ZGVzUmlnaHQgPSB0cnVlO1xuXG5cdFx0XHR9XG5cblx0XHRcdGNvbnN0IHRyYXZlcnNlTGVmdCA9IGZvcmNlQ2hpbGRyZW4gfHwgaW5jbHVkZXNMZWZ0O1xuXHRcdFx0Y29uc3QgdHJhdmVyc2VSaWdodCA9IGZvcmNlQ2hpbGRyZW4gfHwgaW5jbHVkZXNSaWdodDtcblxuXHRcdFx0bGV0IGxlZnRDaGFuZ2UgPSBmYWxzZTtcblx0XHRcdGlmICggdHJhdmVyc2VMZWZ0ICkge1xuXG5cdFx0XHRcdGxlZnRDaGFuZ2UgPSBfdHJhdmVyc2UoIGxlZnQsIGJ5dGVPZmZzZXQsIGZvcmNlQ2hpbGRyZW4gKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRsZXQgcmlnaHRDaGFuZ2UgPSBmYWxzZTtcblx0XHRcdGlmICggdHJhdmVyc2VSaWdodCApIHtcblxuXHRcdFx0XHRyaWdodENoYW5nZSA9IF90cmF2ZXJzZSggcmlnaHQsIGJ5dGVPZmZzZXQsIGZvcmNlQ2hpbGRyZW4gKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRjb25zdCBkaWRDaGFuZ2UgPSBsZWZ0Q2hhbmdlIHx8IHJpZ2h0Q2hhbmdlO1xuXHRcdFx0aWYgKCBkaWRDaGFuZ2UgKSB7XG5cblx0XHRcdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0XHRcdGNvbnN0IGxlZnRfaSA9IGxlZnQgKyBpO1xuXHRcdFx0XHRcdGNvbnN0IHJpZ2h0X2kgPSByaWdodCArIGk7XG5cdFx0XHRcdFx0Y29uc3QgbWluTGVmdFZhbHVlID0gZmxvYXQzMkFycmF5WyBsZWZ0X2kgXTtcblx0XHRcdFx0XHRjb25zdCBtYXhMZWZ0VmFsdWUgPSBmbG9hdDMyQXJyYXlbIGxlZnRfaSArIDMgXTtcblx0XHRcdFx0XHRjb25zdCBtaW5SaWdodFZhbHVlID0gZmxvYXQzMkFycmF5WyByaWdodF9pIF07XG5cdFx0XHRcdFx0Y29uc3QgbWF4UmlnaHRWYWx1ZSA9IGZsb2F0MzJBcnJheVsgcmlnaHRfaSArIDMgXTtcblxuXHRcdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyBpIF0gPSBtaW5MZWZ0VmFsdWUgPCBtaW5SaWdodFZhbHVlID8gbWluTGVmdFZhbHVlIDogbWluUmlnaHRWYWx1ZTtcblx0XHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgaSArIDMgXSA9IG1heExlZnRWYWx1ZSA+IG1heFJpZ2h0VmFsdWUgPyBtYXhMZWZ0VmFsdWUgOiBtYXhSaWdodFZhbHVlO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cdFx0XHRyZXR1cm4gZGlkQ2hhbmdlO1xuXG5cdFx0fVxuXG5cdH1cblxufVxuXG5leHBvcnQgeyByZWZpdF9pbmRpcmVjdCB9O1xuIiwgImltcG9ydCB7IGludGVyc2VjdHNOb2RlQm91bmRzIH0gZnJvbSAnLi4vdXRpbHMvaW50ZXJzZWN0VXRpbHMuanMnO1xuaW1wb3J0IHsgSVNfTEVBRiwgT0ZGU0VULCBDT1VOVCwgTEVGVF9OT0RFLCBSSUdIVF9OT0RFIH0gZnJvbSAnLi4vdXRpbHMvbm9kZUJ1ZmZlclV0aWxzLmpzJztcbmltcG9ydCB7IEJ1ZmZlclN0YWNrIH0gZnJvbSAnLi4vdXRpbHMvQnVmZmVyU3RhY2suanMnO1xuaW1wb3J0ICcuLi91dGlscy9pdGVyYXRpb25VdGlscy5nZW5lcmF0ZWQuanMnO1xuaW1wb3J0IHsgaW50ZXJzZWN0VHJpc19pbmRpcmVjdCB9IGZyb20gJy4uL3V0aWxzL2l0ZXJhdGlvblV0aWxzX2luZGlyZWN0LmdlbmVyYXRlZC5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJyYXljYXN0LnRlbXBsYXRlLmpzXCIuICovXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG5mdW5jdGlvbiByYXljYXN0X2luZGlyZWN0KCBidmgsIHJvb3QsIG1hdGVyaWFsT3JTaWRlLCByYXksIGludGVyc2VjdHMsIG5lYXIsIGZhciApIHtcblxuXHRCdWZmZXJTdGFjay5zZXRCdWZmZXIoIGJ2aC5fcm9vdHNbIHJvb3QgXSApO1xuXHRpZiAoIGludGVyc2VjdHNOb2RlQm91bmRzKCAwLCBCdWZmZXJTdGFjay5mbG9hdDMyQXJyYXksIHJheSwgbmVhciwgZmFyICkgKSB7XG5cblx0XHRfcmF5Y2FzdCggMCwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBpbnRlcnNlY3RzLCBuZWFyLCBmYXIgKTtcblxuXHR9XG5cblx0QnVmZmVyU3RhY2suY2xlYXJCdWZmZXIoKTtcblxufVxuXG5mdW5jdGlvbiBfcmF5Y2FzdCggbm9kZUluZGV4MzIsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgaW50ZXJzZWN0cywgbmVhciwgZmFyICkge1xuXG5cdGNvbnN0IHsgZmxvYXQzMkFycmF5LCB1aW50MTZBcnJheSwgdWludDMyQXJyYXkgfSA9IEJ1ZmZlclN0YWNrO1xuXHRjb25zdCBub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblx0Y29uc3QgaXNMZWFmID0gSVNfTEVBRiggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cdGlmICggaXNMZWFmICkge1xuXG5cdFx0Y29uc3Qgb2Zmc2V0ID0gT0ZGU0VUKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRjb25zdCBjb3VudCA9IENPVU5UKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblxuXHRcdGludGVyc2VjdFRyaXNfaW5kaXJlY3QoIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgb2Zmc2V0LCBjb3VudCwgaW50ZXJzZWN0cywgbmVhciwgZmFyICk7XG5cblxuXHR9IGVsc2Uge1xuXG5cdFx0Y29uc3QgbGVmdEluZGV4ID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXHRcdGlmICggaW50ZXJzZWN0c05vZGVCb3VuZHMoIGxlZnRJbmRleCwgZmxvYXQzMkFycmF5LCByYXksIG5lYXIsIGZhciApICkge1xuXG5cdFx0XHRfcmF5Y2FzdCggbGVmdEluZGV4LCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIGludGVyc2VjdHMsIG5lYXIsIGZhciApO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgcmlnaHRJbmRleCA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGlmICggaW50ZXJzZWN0c05vZGVCb3VuZHMoIHJpZ2h0SW5kZXgsIGZsb2F0MzJBcnJheSwgcmF5LCBuZWFyLCBmYXIgKSApIHtcblxuXHRcdFx0X3JheWNhc3QoIHJpZ2h0SW5kZXgsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgaW50ZXJzZWN0cywgbmVhciwgZmFyICk7XG5cblx0XHR9XG5cblx0fVxuXG59XG5cbmV4cG9ydCB7IHJheWNhc3RfaW5kaXJlY3QgfTtcbiIsICJpbXBvcnQgeyBJU19MRUFGLCBPRkZTRVQsIENPVU5ULCBTUExJVF9BWElTLCBMRUZUX05PREUsIFJJR0hUX05PREUgfSBmcm9tICcuLi91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMnO1xuaW1wb3J0IHsgQnVmZmVyU3RhY2sgfSBmcm9tICcuLi91dGlscy9CdWZmZXJTdGFjay5qcyc7XG5pbXBvcnQgeyBpbnRlcnNlY3RzTm9kZUJvdW5kcyB9IGZyb20gJy4uL3V0aWxzL2ludGVyc2VjdFV0aWxzLmpzJztcbmltcG9ydCAnLi4vdXRpbHMvaXRlcmF0aW9uVXRpbHMuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IGludGVyc2VjdENsb3Nlc3RUcmlfaW5kaXJlY3QgfSBmcm9tICcuLi91dGlscy9pdGVyYXRpb25VdGlsc19pbmRpcmVjdC5nZW5lcmF0ZWQuanMnO1xuXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJyYXljYXN0Rmlyc3QudGVtcGxhdGUuanNcIi4gKi9cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuY29uc3QgX3h5ekZpZWxkcyA9IFsgJ3gnLCAneScsICd6JyBdO1xuXG5mdW5jdGlvbiByYXljYXN0Rmlyc3RfaW5kaXJlY3QoIGJ2aCwgcm9vdCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgbmVhciwgZmFyICkge1xuXG5cdEJ1ZmZlclN0YWNrLnNldEJ1ZmZlciggYnZoLl9yb290c1sgcm9vdCBdICk7XG5cblx0bGV0IHJlc3VsdCA9IG51bGw7XG5cdGlmICggaW50ZXJzZWN0c05vZGVCb3VuZHMoIDAsIEJ1ZmZlclN0YWNrLmZsb2F0MzJBcnJheSwgcmF5LCBuZWFyLCBmYXIgKSApIHtcblxuXHRcdHJlc3VsdCA9IF9yYXljYXN0Rmlyc3QoIDAsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgbmVhciwgZmFyICk7XG5cblx0fVxuXG5cdEJ1ZmZlclN0YWNrLmNsZWFyQnVmZmVyKCk7XG5cblx0cmV0dXJuIHJlc3VsdDtcblxufVxuXG5mdW5jdGlvbiBfcmF5Y2FzdEZpcnN0KCBub2RlSW5kZXgzMiwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBuZWFyLCBmYXIgKSB7XG5cblx0Y29uc3QgeyBmbG9hdDMyQXJyYXksIHVpbnQxNkFycmF5LCB1aW50MzJBcnJheSB9ID0gQnVmZmVyU3RhY2s7XG5cdGxldCBub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblxuXHRjb25zdCBpc0xlYWYgPSBJU19MRUFGKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblx0aWYgKCBpc0xlYWYgKSB7XG5cblx0XHRjb25zdCBvZmZzZXQgPSBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGNvbnN0IGNvdW50ID0gQ09VTlQoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXG5cdFx0cmV0dXJuIGludGVyc2VjdENsb3Nlc3RUcmlfaW5kaXJlY3QoIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgb2Zmc2V0LCBjb3VudCwgbmVhciwgZmFyICk7XG5cblxuXHR9IGVsc2Uge1xuXG5cdFx0Ly8gY29uc2lkZXIgdGhlIHBvc2l0aW9uIG9mIHRoZSBzcGxpdCBwbGFuZSB3aXRoIHJlc3BlY3QgdG8gdGhlIG9uY29taW5nIHJheTsgd2hpY2hldmVyIGRpcmVjdGlvblxuXHRcdC8vIHRoZSByYXkgaXMgY29taW5nIGZyb20sIGxvb2sgZm9yIGFuIGludGVyc2VjdGlvbiBhbW9uZyB0aGF0IHNpZGUgb2YgdGhlIHRyZWUgZmlyc3Rcblx0XHRjb25zdCBzcGxpdEF4aXMgPSBTUExJVF9BWElTKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRjb25zdCB4eXpBeGlzID0gX3h5ekZpZWxkc1sgc3BsaXRBeGlzIF07XG5cdFx0Y29uc3QgcmF5RGlyID0gcmF5LmRpcmVjdGlvblsgeHl6QXhpcyBdO1xuXHRcdGNvbnN0IGxlZnRUb1JpZ2h0ID0gcmF5RGlyID49IDA7XG5cblx0XHQvLyBjMSBpcyB0aGUgY2hpbGQgdG8gY2hlY2sgZmlyc3Rcblx0XHRsZXQgYzEsIGMyO1xuXHRcdGlmICggbGVmdFRvUmlnaHQgKSB7XG5cblx0XHRcdGMxID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXHRcdFx0YzIgPSBSSUdIVF9OT0RFKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdGMxID0gUklHSFRfTk9ERSggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cdFx0XHRjMiA9IExFRlRfTk9ERSggbm9kZUluZGV4MzIgKTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IGMxSW50ZXJzZWN0aW9uID0gaW50ZXJzZWN0c05vZGVCb3VuZHMoIGMxLCBmbG9hdDMyQXJyYXksIHJheSwgbmVhciwgZmFyICk7XG5cdFx0Y29uc3QgYzFSZXN1bHQgPSBjMUludGVyc2VjdGlvbiA/IF9yYXljYXN0Rmlyc3QoIGMxLCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIG5lYXIsIGZhciApIDogbnVsbDtcblxuXHRcdC8vIGlmIHdlIGdvdCBhbiBpbnRlcnNlY3Rpb24gaW4gdGhlIGZpcnN0IG5vZGUgYW5kIGl0J3MgY2xvc2VyIHRoYW4gdGhlIHNlY29uZCBub2RlJ3MgYm91bmRpbmdcblx0XHQvLyBib3gsIHdlIGRvbid0IG5lZWQgdG8gY29uc2lkZXIgdGhlIHNlY29uZCBub2RlIGJlY2F1c2UgaXQgY291bGRuJ3QgcG9zc2libHkgYmUgYSBiZXR0ZXIgcmVzdWx0XG5cdFx0aWYgKCBjMVJlc3VsdCApIHtcblxuXHRcdFx0Ly8gY2hlY2sgaWYgdGhlIHBvaW50IGlzIHdpdGhpbiB0aGUgc2Vjb25kIGJvdW5kc1xuXHRcdFx0Ly8gXCJwb2ludFwiIGlzIGluIHRoZSBsb2NhbCBmcmFtZSBvZiB0aGUgYnZoXG5cdFx0XHRjb25zdCBwb2ludCA9IGMxUmVzdWx0LnBvaW50WyB4eXpBeGlzIF07XG5cdFx0XHRjb25zdCBpc091dHNpZGUgPSBsZWZ0VG9SaWdodCA/XG5cdFx0XHRcdHBvaW50IDw9IGZsb2F0MzJBcnJheVsgYzIgKyBzcGxpdEF4aXMgXSA6IC8vIG1pbiBib3VuZGluZyBkYXRhXG5cdFx0XHRcdHBvaW50ID49IGZsb2F0MzJBcnJheVsgYzIgKyBzcGxpdEF4aXMgKyAzIF07IC8vIG1heCBib3VuZGluZyBkYXRhXG5cblx0XHRcdGlmICggaXNPdXRzaWRlICkge1xuXG5cdFx0XHRcdHJldHVybiBjMVJlc3VsdDtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0Ly8gZWl0aGVyIHRoZXJlIHdhcyBubyBpbnRlcnNlY3Rpb24gaW4gdGhlIGZpcnN0IG5vZGUsIG9yIHRoZXJlIGNvdWxkIHN0aWxsIGJlIGEgY2xvc2VyXG5cdFx0Ly8gaW50ZXJzZWN0aW9uIGluIHRoZSBzZWNvbmQsIHNvIGNoZWNrIHRoZSBzZWNvbmQgbm9kZSBhbmQgdGhlbiB0YWtlIHRoZSBiZXR0ZXIgb2YgdGhlIHR3b1xuXHRcdGNvbnN0IGMySW50ZXJzZWN0aW9uID0gaW50ZXJzZWN0c05vZGVCb3VuZHMoIGMyLCBmbG9hdDMyQXJyYXksIHJheSwgbmVhciwgZmFyICk7XG5cdFx0Y29uc3QgYzJSZXN1bHQgPSBjMkludGVyc2VjdGlvbiA/IF9yYXljYXN0Rmlyc3QoIGMyLCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIG5lYXIsIGZhciApIDogbnVsbDtcblxuXHRcdGlmICggYzFSZXN1bHQgJiYgYzJSZXN1bHQgKSB7XG5cblx0XHRcdHJldHVybiBjMVJlc3VsdC5kaXN0YW5jZSA8PSBjMlJlc3VsdC5kaXN0YW5jZSA/IGMxUmVzdWx0IDogYzJSZXN1bHQ7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRyZXR1cm4gYzFSZXN1bHQgfHwgYzJSZXN1bHQgfHwgbnVsbDtcblxuXHRcdH1cblxuXHR9XG5cbn1cblxuZXhwb3J0IHsgcmF5Y2FzdEZpcnN0X2luZGlyZWN0IH07XG4iLCAiaW1wb3J0IHsgQm94MywgTWF0cml4NCB9IGZyb20gJ3RocmVlJztcbmltcG9ydCB7IE9yaWVudGVkQm94IH0gZnJvbSAnLi4vLi4vbWF0aC9PcmllbnRlZEJveC5qcyc7XG5pbXBvcnQgeyBFeHRlbmRlZFRyaWFuZ2xlIH0gZnJvbSAnLi4vLi4vbWF0aC9FeHRlbmRlZFRyaWFuZ2xlLmpzJztcbmltcG9ydCB7IHNldFRyaWFuZ2xlIH0gZnJvbSAnLi4vLi4vdXRpbHMvVHJpYW5nbGVVdGlsaXRpZXMuanMnO1xuaW1wb3J0IHsgYXJyYXlUb0JveCB9IGZyb20gJy4uLy4uL3V0aWxzL0FycmF5Qm94VXRpbGl0aWVzLmpzJztcbmltcG9ydCB7IElTX0xFQUYsIE9GRlNFVCwgQ09VTlQsIEJPVU5ESU5HX0RBVEFfSU5ERVgsIExFRlRfTk9ERSwgUklHSFRfTk9ERSB9IGZyb20gJy4uL3V0aWxzL25vZGVCdWZmZXJVdGlscy5qcyc7XG5pbXBvcnQgeyBCdWZmZXJTdGFjayB9IGZyb20gJy4uL3V0aWxzL0J1ZmZlclN0YWNrLmpzJztcbmltcG9ydCB7IGdldFRyaUNvdW50IH0gZnJvbSAnLi4vYnVpbGQvZ2VvbWV0cnlVdGlscy5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cbi8qIFRoaXMgZmlsZSBpcyBnZW5lcmF0ZWQgZnJvbSBcImludGVyc2VjdHNHZW9tZXRyeS50ZW1wbGF0ZS5qc1wiLiAqL1xuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuLyogZXNsaW50LWRpc2FibGUgaW5kZW50ICovXG5cbmNvbnN0IGJvdW5kaW5nQm94ID0gLyogQF9fUFVSRV9fICovIG5ldyBCb3gzKCk7XG5jb25zdCB0cmlhbmdsZSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgRXh0ZW5kZWRUcmlhbmdsZSgpO1xuY29uc3QgdHJpYW5nbGUyID0gLyogQF9fUFVSRV9fICovIG5ldyBFeHRlbmRlZFRyaWFuZ2xlKCk7XG5jb25zdCBpbnZlcnRlZE1hdCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTWF0cml4NCgpO1xuXG5jb25zdCBvYmIgPSAvKiBAX19QVVJFX18gKi8gbmV3IE9yaWVudGVkQm94KCk7XG5jb25zdCBvYmIyID0gLyogQF9fUFVSRV9fICovIG5ldyBPcmllbnRlZEJveCgpO1xuXG5mdW5jdGlvbiBpbnRlcnNlY3RzR2VvbWV0cnlfaW5kaXJlY3QoIGJ2aCwgcm9vdCwgb3RoZXJHZW9tZXRyeSwgZ2VvbWV0cnlUb0J2aCApIHtcblxuXHRCdWZmZXJTdGFjay5zZXRCdWZmZXIoIGJ2aC5fcm9vdHNbIHJvb3QgXSApO1xuXHRjb25zdCByZXN1bHQgPSBfaW50ZXJzZWN0c0dlb21ldHJ5KCAwLCBidmgsIG90aGVyR2VvbWV0cnksIGdlb21ldHJ5VG9CdmggKTtcblx0QnVmZmVyU3RhY2suY2xlYXJCdWZmZXIoKTtcblxuXHRyZXR1cm4gcmVzdWx0O1xuXG59XG5cbmZ1bmN0aW9uIF9pbnRlcnNlY3RzR2VvbWV0cnkoIG5vZGVJbmRleDMyLCBidmgsIG90aGVyR2VvbWV0cnksIGdlb21ldHJ5VG9CdmgsIGNhY2hlZE9iYiA9IG51bGwgKSB7XG5cblx0Y29uc3QgeyBmbG9hdDMyQXJyYXksIHVpbnQxNkFycmF5LCB1aW50MzJBcnJheSB9ID0gQnVmZmVyU3RhY2s7XG5cdGxldCBub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblxuXHRpZiAoIGNhY2hlZE9iYiA9PT0gbnVsbCApIHtcblxuXHRcdGlmICggISBvdGhlckdlb21ldHJ5LmJvdW5kaW5nQm94ICkge1xuXG5cdFx0XHRvdGhlckdlb21ldHJ5LmNvbXB1dGVCb3VuZGluZ0JveCgpO1xuXG5cdFx0fVxuXG5cdFx0b2JiLnNldCggb3RoZXJHZW9tZXRyeS5ib3VuZGluZ0JveC5taW4sIG90aGVyR2VvbWV0cnkuYm91bmRpbmdCb3gubWF4LCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0Y2FjaGVkT2JiID0gb2JiO1xuXG5cdH1cblxuXHRjb25zdCBpc0xlYWYgPSBJU19MRUFGKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblx0aWYgKCBpc0xlYWYgKSB7XG5cblx0XHRjb25zdCB0aGlzR2VvbWV0cnkgPSBidmguZ2VvbWV0cnk7XG5cdFx0Y29uc3QgdGhpc0luZGV4ID0gdGhpc0dlb21ldHJ5LmluZGV4O1xuXHRcdGNvbnN0IHRoaXNQb3MgPSB0aGlzR2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblxuXHRcdGNvbnN0IG90aGVySW5kZXggPSBvdGhlckdlb21ldHJ5LmluZGV4O1xuXHRcdGNvbnN0IG90aGVyUG9zID0gb3RoZXJHZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXG5cdFx0Y29uc3Qgb2Zmc2V0ID0gT0ZGU0VUKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRjb25zdCBjb3VudCA9IENPVU5UKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblxuXHRcdC8vIGdldCB0aGUgaW52ZXJzZSBvZiB0aGUgZ2VvbWV0cnkgbWF0cml4IHNvIHdlIGNhbiB0cmFuc2Zvcm0gb3VyIHRyaWFuZ2xlcyBpbnRvIHRoZVxuXHRcdC8vIGdlb21ldHJ5IHNwYWNlIHdlJ3JlIHRyeWluZyB0byB0ZXN0LiBXZSBhc3N1bWUgdGhlcmUgYXJlIGZld2VyIHRyaWFuZ2xlcyBiZWluZyBjaGVja2VkXG5cdFx0Ly8gaGVyZS5cblx0XHRpbnZlcnRlZE1hdC5jb3B5KCBnZW9tZXRyeVRvQnZoICkuaW52ZXJ0KCk7XG5cblx0XHRpZiAoIG90aGVyR2VvbWV0cnkuYm91bmRzVHJlZSApIHtcblxuXHRcdFx0Ly8gaWYgdGhlcmUncyBhIGJvdW5kcyB0cmVlXG5cdFx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCBub2RlSW5kZXgzMiApLCBmbG9hdDMyQXJyYXksIG9iYjIgKTtcblx0XHRcdG9iYjIubWF0cml4LmNvcHkoIGludmVydGVkTWF0ICk7XG5cdFx0XHRvYmIyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0Ly8gVE9ETzogdXNlIGEgdHJpYW5nbGUgaXRlcmF0aW9uIGZ1bmN0aW9uIGhlcmVcblx0XHRcdGNvbnN0IHJlcyA9IG90aGVyR2VvbWV0cnkuYm91bmRzVHJlZS5zaGFwZWNhc3QoIHtcblxuXHRcdFx0XHRpbnRlcnNlY3RzQm91bmRzOiBib3ggPT4gb2JiMi5pbnRlcnNlY3RzQm94KCBib3ggKSxcblxuXHRcdFx0XHRpbnRlcnNlY3RzVHJpYW5nbGU6IHRyaSA9PiB7XG5cblx0XHRcdFx0XHR0cmkuYS5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHR0cmkuYi5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHR0cmkuYy5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHR0cmkubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBjb3VudCArIG9mZnNldDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdFx0XHRcdC8vIHRoaXMgdHJpYW5nbGUgbmVlZHMgdG8gYmUgdHJhbnNmb3JtZWQgaW50byB0aGUgY3VycmVudCBCVkggY29vcmRpbmF0ZSBmcmFtZVxuXHRcdFx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlMiwgMyAqIGJ2aC5yZXNvbHZlVHJpYW5nbGVJbmRleCggaSApLCB0aGlzSW5kZXgsIHRoaXNQb3MgKTtcblx0XHRcdFx0XHRcdHRyaWFuZ2xlMi5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cdFx0XHRcdFx0XHRpZiAoIHRyaS5pbnRlcnNlY3RzVHJpYW5nbGUoIHRyaWFuZ2xlMiApICkge1xuXG5cdFx0XHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHR9XG5cblxuXHRcdFx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH0gKTtcblxuXHRcdFx0cmV0dXJuIHJlcztcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdC8vIGlmIHdlJ3JlIGp1c3QgZGVhbGluZyB3aXRoIHJhdyBnZW9tZXRyeVxuXHRcdFx0Y29uc3Qgb3RoZXJUcmlhbmdsZUNvdW50ID0gZ2V0VHJpQ291bnQoIG90aGVyR2VvbWV0cnkgKTtcblxuXHRcdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBjb3VudCArIG9mZnNldDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdFx0Ly8gdGhpcyB0cmlhbmdsZSBuZWVkcyB0byBiZSB0cmFuc2Zvcm1lZCBpbnRvIHRoZSBjdXJyZW50IEJWSCBjb29yZGluYXRlIGZyYW1lXG5cdFx0XHRcdGNvbnN0IHRpID0gYnZoLnJlc29sdmVUcmlhbmdsZUluZGV4KCBpICk7XG5cdFx0XHRcdHNldFRyaWFuZ2xlKCB0cmlhbmdsZSwgMyAqIHRpLCB0aGlzSW5kZXgsIHRoaXNQb3MgKTtcblxuXG5cdFx0XHRcdHRyaWFuZ2xlLmEuYXBwbHlNYXRyaXg0KCBpbnZlcnRlZE1hdCApO1xuXHRcdFx0XHR0cmlhbmdsZS5iLmFwcGx5TWF0cml4NCggaW52ZXJ0ZWRNYXQgKTtcblx0XHRcdFx0dHJpYW5nbGUuYy5hcHBseU1hdHJpeDQoIGludmVydGVkTWF0ICk7XG5cdFx0XHRcdHRyaWFuZ2xlLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRmb3IgKCBsZXQgaTIgPSAwLCBsMiA9IG90aGVyVHJpYW5nbGVDb3VudCAqIDM7IGkyIDwgbDI7IGkyICs9IDMgKSB7XG5cblx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCBpMiwgb3RoZXJJbmRleCwgb3RoZXJQb3MgKTtcblx0XHRcdFx0XHR0cmlhbmdsZTIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0aWYgKCB0cmlhbmdsZS5pbnRlcnNlY3RzVHJpYW5nbGUoIHRyaWFuZ2xlMiApICkge1xuXG5cdFx0XHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXG5cdFx0fVxuXG5cdH0gZWxzZSB7XG5cblx0XHRjb25zdCBsZWZ0ID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXHRcdGNvbnN0IHJpZ2h0ID0gUklHSFRfTk9ERSggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cblx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCBsZWZ0ICksIGZsb2F0MzJBcnJheSwgYm91bmRpbmdCb3ggKTtcblx0XHRjb25zdCBsZWZ0SW50ZXJzZWN0aW9uID1cblx0XHRcdGNhY2hlZE9iYi5pbnRlcnNlY3RzQm94KCBib3VuZGluZ0JveCApICYmXG5cdFx0XHRfaW50ZXJzZWN0c0dlb21ldHJ5KCBsZWZ0LCBidmgsIG90aGVyR2VvbWV0cnksIGdlb21ldHJ5VG9CdmgsIGNhY2hlZE9iYiApO1xuXG5cdFx0aWYgKCBsZWZ0SW50ZXJzZWN0aW9uICkgcmV0dXJuIHRydWU7XG5cblx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCByaWdodCApLCBmbG9hdDMyQXJyYXksIGJvdW5kaW5nQm94ICk7XG5cdFx0Y29uc3QgcmlnaHRJbnRlcnNlY3Rpb24gPVxuXHRcdFx0Y2FjaGVkT2JiLmludGVyc2VjdHNCb3goIGJvdW5kaW5nQm94ICkgJiZcblx0XHRcdF9pbnRlcnNlY3RzR2VvbWV0cnkoIHJpZ2h0LCBidmgsIG90aGVyR2VvbWV0cnksIGdlb21ldHJ5VG9CdmgsIGNhY2hlZE9iYiApO1xuXG5cdFx0aWYgKCByaWdodEludGVyc2VjdGlvbiApIHJldHVybiB0cnVlO1xuXG5cdFx0cmV0dXJuIGZhbHNlO1xuXG5cdH1cblxufVxuXG5leHBvcnQgeyBpbnRlcnNlY3RzR2VvbWV0cnlfaW5kaXJlY3QgfTtcbiIsICJpbXBvcnQgeyBNYXRyaXg0LCBWZWN0b3IzIH0gZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgT3JpZW50ZWRCb3ggfSBmcm9tICcuLi8uLi9tYXRoL09yaWVudGVkQm94LmpzJztcbmltcG9ydCB7IHNldFRyaWFuZ2xlIH0gZnJvbSAnLi4vLi4vdXRpbHMvVHJpYW5nbGVVdGlsaXRpZXMuanMnO1xuaW1wb3J0IHsgZ2V0VHJpQ291bnQgfSBmcm9tICcuLi9idWlsZC9nZW9tZXRyeVV0aWxzLmpzJztcbmltcG9ydCB7IEV4dGVuZGVkVHJpYW5nbGVQb29sIH0gZnJvbSAnLi4vLi4vdXRpbHMvRXh0ZW5kZWRUcmlhbmdsZVBvb2wuanMnO1xuXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuLyogVGhpcyBmaWxlIGlzIGdlbmVyYXRlZCBmcm9tIFwiY2xvc2VzdFBvaW50VG9HZW9tZXRyeS50ZW1wbGF0ZS5qc1wiLiAqL1xuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuY29uc3QgdGVtcE1hdHJpeCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTWF0cml4NCgpO1xuY29uc3Qgb2JiID0gLyogQF9fUFVSRV9fICovIG5ldyBPcmllbnRlZEJveCgpO1xuY29uc3Qgb2JiMiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgT3JpZW50ZWRCb3goKTtcbmNvbnN0IHRlbXAxID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCB0ZW1wMiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuY29uc3QgdGVtcDMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IHRlbXA0ID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cbmZ1bmN0aW9uIGNsb3Nlc3RQb2ludFRvR2VvbWV0cnlfaW5kaXJlY3QoXG5cdGJ2aCxcblx0b3RoZXJHZW9tZXRyeSxcblx0Z2VvbWV0cnlUb0J2aCxcblx0dGFyZ2V0MSA9IHsgfSxcblx0dGFyZ2V0MiA9IHsgfSxcblx0bWluVGhyZXNob2xkID0gMCxcblx0bWF4VGhyZXNob2xkID0gSW5maW5pdHksXG4pIHtcblxuXHRpZiAoICEgb3RoZXJHZW9tZXRyeS5ib3VuZGluZ0JveCApIHtcblxuXHRcdG90aGVyR2VvbWV0cnkuY29tcHV0ZUJvdW5kaW5nQm94KCk7XG5cblx0fVxuXG5cdG9iYi5zZXQoIG90aGVyR2VvbWV0cnkuYm91bmRpbmdCb3gubWluLCBvdGhlckdlb21ldHJ5LmJvdW5kaW5nQm94Lm1heCwgZ2VvbWV0cnlUb0J2aCApO1xuXHRvYmIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdGNvbnN0IGdlb21ldHJ5ID0gYnZoLmdlb21ldHJ5O1xuXHRjb25zdCBwb3MgPSBnZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXHRjb25zdCBpbmRleCA9IGdlb21ldHJ5LmluZGV4O1xuXHRjb25zdCBvdGhlclBvcyA9IG90aGVyR2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblx0Y29uc3Qgb3RoZXJJbmRleCA9IG90aGVyR2VvbWV0cnkuaW5kZXg7XG5cdGNvbnN0IHRyaWFuZ2xlID0gRXh0ZW5kZWRUcmlhbmdsZVBvb2wuZ2V0UHJpbWl0aXZlKCk7XG5cdGNvbnN0IHRyaWFuZ2xlMiA9IEV4dGVuZGVkVHJpYW5nbGVQb29sLmdldFByaW1pdGl2ZSgpO1xuXG5cdGxldCB0ZW1wVGFyZ2V0MSA9IHRlbXAxO1xuXHRsZXQgdGVtcFRhcmdldERlc3QxID0gdGVtcDI7XG5cdGxldCB0ZW1wVGFyZ2V0MiA9IG51bGw7XG5cdGxldCB0ZW1wVGFyZ2V0RGVzdDIgPSBudWxsO1xuXG5cdGlmICggdGFyZ2V0MiApIHtcblxuXHRcdHRlbXBUYXJnZXQyID0gdGVtcDM7XG5cdFx0dGVtcFRhcmdldERlc3QyID0gdGVtcDQ7XG5cblx0fVxuXG5cdGxldCBjbG9zZXN0RGlzdGFuY2UgPSBJbmZpbml0eTtcblx0bGV0IGNsb3Nlc3REaXN0YW5jZVRyaUluZGV4ID0gbnVsbDtcblx0bGV0IGNsb3Nlc3REaXN0YW5jZU90aGVyVHJpSW5kZXggPSBudWxsO1xuXHR0ZW1wTWF0cml4LmNvcHkoIGdlb21ldHJ5VG9CdmggKS5pbnZlcnQoKTtcblx0b2JiMi5tYXRyaXguY29weSggdGVtcE1hdHJpeCApO1xuXHRidmguc2hhcGVjYXN0KFxuXHRcdHtcblxuXHRcdFx0Ym91bmRzVHJhdmVyc2VPcmRlcjogYm94ID0+IHtcblxuXHRcdFx0XHRyZXR1cm4gb2JiLmRpc3RhbmNlVG9Cb3goIGJveCApO1xuXG5cdFx0XHR9LFxuXG5cdFx0XHRpbnRlcnNlY3RzQm91bmRzOiAoIGJveCwgaXNMZWFmLCBzY29yZSApID0+IHtcblxuXHRcdFx0XHRpZiAoIHNjb3JlIDwgY2xvc2VzdERpc3RhbmNlICYmIHNjb3JlIDwgbWF4VGhyZXNob2xkICkge1xuXG5cdFx0XHRcdFx0Ly8gaWYgd2Uga25vdyB0aGUgdHJpYW5nbGVzIG9mIHRoaXMgYm91bmRzIHdpbGwgYmUgaW50ZXJzZWN0ZWQgbmV4dCB0aGVuXG5cdFx0XHRcdFx0Ly8gc2F2ZSB0aGUgYm91bmRzIHRvIHVzZSBkdXJpbmcgdHJpYW5nbGUgY2hlY2tzLlxuXHRcdFx0XHRcdGlmICggaXNMZWFmICkge1xuXG5cdFx0XHRcdFx0XHRvYmIyLm1pbi5jb3B5KCBib3gubWluICk7XG5cdFx0XHRcdFx0XHRvYmIyLm1heC5jb3B5KCBib3gubWF4ICk7XG5cdFx0XHRcdFx0XHRvYmIyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHRcdH0sXG5cblx0XHRcdGludGVyc2VjdHNSYW5nZTogKCBvZmZzZXQsIGNvdW50ICkgPT4ge1xuXG5cdFx0XHRcdGlmICggb3RoZXJHZW9tZXRyeS5ib3VuZHNUcmVlICkge1xuXG5cdFx0XHRcdFx0Ly8gaWYgdGhlIG90aGVyIGdlb21ldHJ5IGhhcyBhIGJ2aCB0aGVuIHVzZSB0aGUgYWNjZWxlcmF0ZWQgcGF0aCB3aGVyZSB3ZSB1c2Ugc2hhcGVjYXN0IHRvIGZpbmRcblx0XHRcdFx0XHQvLyB0aGUgY2xvc2VzdCBib3VuZHMgaW4gdGhlIG90aGVyIGdlb21ldHJ5IHRvIGNoZWNrLlxuXHRcdFx0XHRcdGNvbnN0IG90aGVyQnZoID0gb3RoZXJHZW9tZXRyeS5ib3VuZHNUcmVlO1xuXHRcdFx0XHRcdHJldHVybiBvdGhlckJ2aC5zaGFwZWNhc3QoIHtcblx0XHRcdFx0XHRcdGJvdW5kc1RyYXZlcnNlT3JkZXI6IGJveCA9PiB7XG5cblx0XHRcdFx0XHRcdFx0cmV0dXJuIG9iYjIuZGlzdGFuY2VUb0JveCggYm94ICk7XG5cblx0XHRcdFx0XHRcdH0sXG5cblx0XHRcdFx0XHRcdGludGVyc2VjdHNCb3VuZHM6ICggYm94LCBpc0xlYWYsIHNjb3JlICkgPT4ge1xuXG5cdFx0XHRcdFx0XHRcdHJldHVybiBzY29yZSA8IGNsb3Nlc3REaXN0YW5jZSAmJiBzY29yZSA8IG1heFRocmVzaG9sZDtcblxuXHRcdFx0XHRcdFx0fSxcblxuXHRcdFx0XHRcdFx0aW50ZXJzZWN0c1JhbmdlOiAoIG90aGVyT2Zmc2V0LCBvdGhlckNvdW50ICkgPT4ge1xuXG5cdFx0XHRcdFx0XHRcdGZvciAoIGxldCBpMiA9IG90aGVyT2Zmc2V0LCBsMiA9IG90aGVyT2Zmc2V0ICsgb3RoZXJDb3VudDsgaTIgPCBsMjsgaTIgKysgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRjb25zdCB0aTIgPSBvdGhlckJ2aC5yZXNvbHZlVHJpYW5nbGVJbmRleCggaTIgKTtcblx0XHRcdFx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCAzICogdGkyLCBvdGhlckluZGV4LCBvdGhlclBvcyApO1xuXG5cdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUyLmEuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUyLmIuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUyLmMuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRcdFx0XHRcdGZvciAoIGxldCBpID0gb2Zmc2V0LCBsID0gb2Zmc2V0ICsgY291bnQ7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRjb25zdCB0aSA9IGJ2aC5yZXNvbHZlVHJpYW5nbGVJbmRleCggaSApO1xuXHRcdFx0XHRcdFx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlLCAzICogdGksIGluZGV4LCBwb3MgKTtcblxuXHRcdFx0XHRcdFx0XHRcdFx0dHJpYW5nbGUubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRjb25zdCBkaXN0ID0gdHJpYW5nbGUuZGlzdGFuY2VUb1RyaWFuZ2xlKCB0cmlhbmdsZTIsIHRlbXBUYXJnZXQxLCB0ZW1wVGFyZ2V0MiApO1xuXHRcdFx0XHRcdFx0XHRcdFx0aWYgKCBkaXN0IDwgY2xvc2VzdERpc3RhbmNlICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdHRlbXBUYXJnZXREZXN0MS5jb3B5KCB0ZW1wVGFyZ2V0MSApO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdGlmICggdGVtcFRhcmdldERlc3QyICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdFx0dGVtcFRhcmdldERlc3QyLmNvcHkoIHRlbXBUYXJnZXQyICk7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdGNsb3Nlc3REaXN0YW5jZSA9IGRpc3Q7XG5cdFx0XHRcdFx0XHRcdFx0XHRcdGNsb3Nlc3REaXN0YW5jZVRyaUluZGV4ID0gaTtcblx0XHRcdFx0XHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlT3RoZXJUcmlJbmRleCA9IGkyO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0XHRcdC8vIHN0b3AgdHJhdmVyc2FsIGlmIHdlIGZpbmQgYSBwb2ludCB0aGF0J3MgdW5kZXIgdGhlIGdpdmVuIHRocmVzaG9sZFxuXHRcdFx0XHRcdFx0XHRcdFx0aWYgKCBkaXN0IDwgbWluVGhyZXNob2xkICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0XHR9LFxuXHRcdFx0XHRcdH0gKTtcblxuXHRcdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdFx0Ly8gSWYgbm8gYm91bmRzIHRyZWUgdGhlbiB3ZSdsbCBqdXN0IGNoZWNrIGV2ZXJ5IHRyaWFuZ2xlLlxuXHRcdFx0XHRcdGNvbnN0IHRyaUNvdW50ID0gZ2V0VHJpQ291bnQoIG90aGVyR2VvbWV0cnkgKTtcblx0XHRcdFx0XHRmb3IgKCBsZXQgaTIgPSAwLCBsMiA9IHRyaUNvdW50OyBpMiA8IGwyOyBpMiArKyApIHtcblxuXHRcdFx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlMiwgMyAqIGkyLCBvdGhlckluZGV4LCBvdGhlclBvcyApO1xuXHRcdFx0XHRcdFx0dHJpYW5nbGUyLmEuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHR0cmlhbmdsZTIuYi5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdHRyaWFuZ2xlMi5jLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdFx0dHJpYW5nbGUyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRcdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdFx0XHRcdFx0Y29uc3QgdGkgPSBidmgucmVzb2x2ZVRyaWFuZ2xlSW5kZXgoIGkgKTtcblx0XHRcdFx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlLCAzICogdGksIGluZGV4LCBwb3MgKTtcblxuXHRcdFx0XHRcdFx0XHR0cmlhbmdsZS5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdFx0XHRcdFx0Y29uc3QgZGlzdCA9IHRyaWFuZ2xlLmRpc3RhbmNlVG9UcmlhbmdsZSggdHJpYW5nbGUyLCB0ZW1wVGFyZ2V0MSwgdGVtcFRhcmdldDIgKTtcblx0XHRcdFx0XHRcdFx0aWYgKCBkaXN0IDwgY2xvc2VzdERpc3RhbmNlICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0dGVtcFRhcmdldERlc3QxLmNvcHkoIHRlbXBUYXJnZXQxICk7XG5cblx0XHRcdFx0XHRcdFx0XHRpZiAoIHRlbXBUYXJnZXREZXN0MiApIHtcblxuXHRcdFx0XHRcdFx0XHRcdFx0dGVtcFRhcmdldERlc3QyLmNvcHkoIHRlbXBUYXJnZXQyICk7XG5cblx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2UgPSBkaXN0O1xuXHRcdFx0XHRcdFx0XHRcdGNsb3Nlc3REaXN0YW5jZVRyaUluZGV4ID0gaTtcblx0XHRcdFx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VPdGhlclRyaUluZGV4ID0gaTI7XG5cblx0XHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0XHRcdC8vIHN0b3AgdHJhdmVyc2FsIGlmIHdlIGZpbmQgYSBwb2ludCB0aGF0J3MgdW5kZXIgdGhlIGdpdmVuIHRocmVzaG9sZFxuXHRcdFx0XHRcdFx0XHRpZiAoIGRpc3QgPCBtaW5UaHJlc2hvbGQgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHR9XG5cblx0XHRcdH0sXG5cblx0XHR9XG5cblx0KTtcblxuXHRFeHRlbmRlZFRyaWFuZ2xlUG9vbC5yZWxlYXNlUHJpbWl0aXZlKCB0cmlhbmdsZSApO1xuXHRFeHRlbmRlZFRyaWFuZ2xlUG9vbC5yZWxlYXNlUHJpbWl0aXZlKCB0cmlhbmdsZTIgKTtcblxuXHRpZiAoIGNsb3Nlc3REaXN0YW5jZSA9PT0gSW5maW5pdHkgKSB7XG5cblx0XHRyZXR1cm4gbnVsbDtcblxuXHR9XG5cblx0aWYgKCAhIHRhcmdldDEucG9pbnQgKSB7XG5cblx0XHR0YXJnZXQxLnBvaW50ID0gdGVtcFRhcmdldERlc3QxLmNsb25lKCk7XG5cblx0fSBlbHNlIHtcblxuXHRcdHRhcmdldDEucG9pbnQuY29weSggdGVtcFRhcmdldERlc3QxICk7XG5cblx0fVxuXG5cdHRhcmdldDEuZGlzdGFuY2UgPSBjbG9zZXN0RGlzdGFuY2UsXG5cdHRhcmdldDEuZmFjZUluZGV4ID0gY2xvc2VzdERpc3RhbmNlVHJpSW5kZXg7XG5cblx0aWYgKCB0YXJnZXQyICkge1xuXG5cdFx0aWYgKCAhIHRhcmdldDIucG9pbnQgKSB0YXJnZXQyLnBvaW50ID0gdGVtcFRhcmdldERlc3QyLmNsb25lKCk7XG5cdFx0ZWxzZSB0YXJnZXQyLnBvaW50LmNvcHkoIHRlbXBUYXJnZXREZXN0MiApO1xuXHRcdHRhcmdldDIucG9pbnQuYXBwbHlNYXRyaXg0KCB0ZW1wTWF0cml4ICk7XG5cdFx0dGVtcFRhcmdldERlc3QxLmFwcGx5TWF0cml4NCggdGVtcE1hdHJpeCApO1xuXHRcdHRhcmdldDIuZGlzdGFuY2UgPSB0ZW1wVGFyZ2V0RGVzdDEuc3ViKCB0YXJnZXQyLnBvaW50ICkubGVuZ3RoKCk7XG5cdFx0dGFyZ2V0Mi5mYWNlSW5kZXggPSBjbG9zZXN0RGlzdGFuY2VPdGhlclRyaUluZGV4O1xuXG5cdH1cblxuXHRyZXR1cm4gdGFyZ2V0MTtcblxufVxuXG5leHBvcnQgeyBjbG9zZXN0UG9pbnRUb0dlb21ldHJ5X2luZGlyZWN0IH07XG4iLCAiLy8gY29udmVydHMgdGhlIGdpdmVuIEJWSCByYXljYXN0IGludGVyc2VjdGlvbiB0byBhbGlnbiB3aXRoIHRoZSB0aHJlZS5qcyByYXljYXN0XG4vLyBzdHJ1Y3R1cmUgKGluY2x1ZGUgb2JqZWN0LCB3b3JsZCBzcGFjZSBkaXN0YW5jZSBhbmQgcG9pbnQpLlxuZXhwb3J0IGZ1bmN0aW9uIGNvbnZlcnRSYXljYXN0SW50ZXJzZWN0KCBoaXQsIG9iamVjdCwgcmF5Y2FzdGVyICkge1xuXG5cdGlmICggaGl0ID09PSBudWxsICkge1xuXG5cdFx0cmV0dXJuIG51bGw7XG5cblx0fVxuXG5cdGhpdC5wb2ludC5hcHBseU1hdHJpeDQoIG9iamVjdC5tYXRyaXhXb3JsZCApO1xuXHRoaXQuZGlzdGFuY2UgPSBoaXQucG9pbnQuZGlzdGFuY2VUbyggcmF5Y2FzdGVyLnJheS5vcmlnaW4gKTtcblx0aGl0Lm9iamVjdCA9IG9iamVjdDtcblxuXHRyZXR1cm4gaGl0O1xuXG59XG4iLCAiLyoqIEBpbXBvcnQgeyBSYXljYXN0ZXIsIEludGVyc2VjdGlvbiB9IGZyb20gJ3RocmVlJyAqL1xuLyoqIEBpbXBvcnQgeyBHZW9tZXRyeUJWSCB9IGZyb20gJy4uL2NvcmUvR2VvbWV0cnlCVkguanMnICovXG5pbXBvcnQgeyBNZXNoLCBQb2ludHMsIExpbmUsIExpbmVMb29wLCBMaW5lU2VnbWVudHMsIFNwaGVyZSwgQmF0Y2hlZE1lc2gsIFJFVklTSU9OIH0gZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgTWVzaEJWSCB9IGZyb20gJy4uL2NvcmUvTWVzaEJWSC5qcyc7XG5cbmNvbnN0IElTX1JFVklTSU9OXzE2NiA9IHBhcnNlSW50KCBSRVZJU0lPTiApID49IDE2NjtcblxuLy8gVE9ETzogaG93IGNhbiB3ZSBleHBhbmQgdGhlc2UgcmF5Y2FzdCBmdW5jdGlvbnM/XG5jb25zdCBfcmF5Y2FzdEZ1bmN0aW9ucyA9IHtcblx0J01lc2gnOiBNZXNoLnByb3RvdHlwZS5yYXljYXN0LFxuXHQnTGluZSc6IExpbmUucHJvdG90eXBlLnJheWNhc3QsXG5cdCdMaW5lU2VnbWVudHMnOiBMaW5lU2VnbWVudHMucHJvdG90eXBlLnJheWNhc3QsXG5cdCdMaW5lTG9vcCc6IExpbmVMb29wLnByb3RvdHlwZS5yYXljYXN0LFxuXHQnUG9pbnRzJzogUG9pbnRzLnByb3RvdHlwZS5yYXljYXN0LFxuXHQnQmF0Y2hlZE1lc2gnOiBCYXRjaGVkTWVzaC5wcm90b3R5cGUucmF5Y2FzdCxcbn07XG5cbmNvbnN0IF9tZXNoID0gLyogQF9fUFVSRV9fICovIG5ldyBNZXNoKCk7XG5jb25zdCBfYmF0Y2hJbnRlcnNlY3RzID0gW107XG5cbi8qKlxuICogQW4gYWNjZWxlcmF0ZWQgcmF5Y2FzdCBmdW5jdGlvbiB3aXRoIHRoZSBzYW1lIHNpZ25hdHVyZSBhcyBgVEhSRUUuTWVzaC5yYXljYXN0YC4gVXNlcyB0aGUgQlZIXG4gKiBmb3IgcmF5Y2FzdGluZyBpZiBpdCdzIGF2YWlsYWJsZSBvdGhlcndpc2UgaXQgZmFsbHMgYmFjayB0byB0aGUgYnVpbHQtaW4gYXBwcm9hY2guIFRoZSByZXN1bHRzXG4gKiBvZiB0aGUgZnVuY3Rpb24gYXJlIGRlc2lnbmVkIHRvIGJlIGlkZW50aWNhbCB0byB0aGUgcmVzdWx0cyBvZiB0aGUgY29udmVudGlvbmFsXG4gKiBgVEhSRUUuTWVzaC5yYXljYXN0YCByZXN1bHRzLlxuICpcbiAqIElmIHRoZSByYXljYXN0ZXIgb2JqZWN0IGJlaW5nIHVzZWQgaGFzIGEgcHJvcGVydHkgYGZpcnN0SGl0T25seWAgc2V0IHRvIGB0cnVlYCwgdGhlbiB0aGVcbiAqIHJheWNhc3Rpbmcgd2lsbCB0ZXJtaW5hdGUgYXMgc29vbiBhcyBpdCBmaW5kcyB0aGUgY2xvc2VzdCBpbnRlcnNlY3Rpb24gdG8gdGhlIHJheSdzIG9yaWdpbiBhbmRcbiAqIHJldHVybiBvbmx5IHRoYXQgaW50ZXJzZWN0aW9uLiBUaGlzIGlzIHR5cGljYWxseSBzZXZlcmFsIHRpbWVzIGZhc3RlciB0aGFuIHNlYXJjaGluZyBmb3IgYWxsXG4gKiBpbnRlcnNlY3Rpb25zLlxuICpcbiAqIEBzZWN0aW9uIEV4dGVuc2lvbiBVdGlsaXRpZXNcbiAqIEBwYXJhbSB7UmF5Y2FzdGVyfSByYXljYXN0ZXJcbiAqIEBwYXJhbSB7QXJyYXk8SW50ZXJzZWN0aW9uPn0gaW50ZXJzZWN0c1xuICogQHJldHVybnMge3ZvaWR9XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBhY2NlbGVyYXRlZFJheWNhc3QoIHJheWNhc3RlciwgaW50ZXJzZWN0cyApIHtcblxuXHRpZiAoIHRoaXMuaXNCYXRjaGVkTWVzaCApIHtcblxuXHRcdGFjY2VsZXJhdGVkQmF0Y2hlZE1lc2hSYXljYXN0LmNhbGwoIHRoaXMsIHJheWNhc3RlciwgaW50ZXJzZWN0cyApO1xuXG5cdH0gZWxzZSB7XG5cblx0XHRjb25zdCB7IGdlb21ldHJ5IH0gPSB0aGlzO1xuXHRcdGlmICggZ2VvbWV0cnkuYm91bmRzVHJlZSApIHtcblxuXHRcdFx0Z2VvbWV0cnkuYm91bmRzVHJlZS5yYXljYXN0T2JqZWN0M0QoIHRoaXMsIHJheWNhc3RlciwgaW50ZXJzZWN0cyApO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0bGV0IHJheWNhc3RGdW5jdGlvbjtcblx0XHRcdGlmICggdGhpcyBpbnN0YW5jZW9mIE1lc2ggKSB7XG5cblx0XHRcdFx0cmF5Y2FzdEZ1bmN0aW9uID0gX3JheWNhc3RGdW5jdGlvbnMuTWVzaDtcblxuXHRcdFx0fSBlbHNlIGlmICggdGhpcyBpbnN0YW5jZW9mIExpbmVTZWdtZW50cyApIHtcblxuXHRcdFx0XHRyYXljYXN0RnVuY3Rpb24gPSBfcmF5Y2FzdEZ1bmN0aW9ucy5MaW5lU2VnbWVudHM7XG5cblx0XHRcdH0gZWxzZSBpZiAoIHRoaXMgaW5zdGFuY2VvZiBMaW5lTG9vcCApIHtcblxuXHRcdFx0XHRyYXljYXN0RnVuY3Rpb24gPSBfcmF5Y2FzdEZ1bmN0aW9ucy5MaW5lTG9vcDtcblxuXHRcdFx0fSBlbHNlIGlmICggdGhpcyBpbnN0YW5jZW9mIExpbmUgKSB7XG5cblx0XHRcdFx0cmF5Y2FzdEZ1bmN0aW9uID0gX3JheWNhc3RGdW5jdGlvbnMuTGluZTtcblxuXHRcdFx0fSBlbHNlIGlmICggdGhpcyBpbnN0YW5jZW9mIFBvaW50cyApIHtcblxuXHRcdFx0XHRyYXljYXN0RnVuY3Rpb24gPSBfcmF5Y2FzdEZ1bmN0aW9ucy5Qb2ludHM7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0dGhyb3cgbmV3IEVycm9yKCAnQlZIOiBGYWxsYmFjayByYXljYXN0IGZ1bmN0aW9uIG5vdCBmb3VuZC4nICk7XG5cblx0XHRcdH1cblxuXHRcdFx0cmF5Y2FzdEZ1bmN0aW9uLmNhbGwoIHRoaXMsIHJheWNhc3RlciwgaW50ZXJzZWN0cyApO1xuXG5cdFx0fVxuXG5cdH1cblxufVxuXG5mdW5jdGlvbiBhY2NlbGVyYXRlZEJhdGNoZWRNZXNoUmF5Y2FzdCggcmF5Y2FzdGVyLCBpbnRlcnNlY3RzICkge1xuXG5cdGlmICggdGhpcy5ib3VuZHNUcmVlcyApIHtcblxuXHRcdC8vIFRPRE86IHJlbW92ZSB1c2Ugb2YgZ2VvbWV0cnkgaW5mbywgaW5zdGFuY2UgaW5mbyB3aGVuIHIxNzAgaXMgbWluaW11bSB2ZXJzaW9uXG5cdFx0Y29uc3QgYm91bmRzVHJlZXMgPSB0aGlzLmJvdW5kc1RyZWVzO1xuXHRcdGNvbnN0IGRyYXdJbmZvID0gdGhpcy5fZHJhd0luZm8gfHwgdGhpcy5faW5zdGFuY2VJbmZvO1xuXHRcdGNvbnN0IGRyYXdSYW5nZXMgPSB0aGlzLl9kcmF3UmFuZ2VzIHx8IHRoaXMuX2dlb21ldHJ5SW5mbztcblx0XHRjb25zdCBtYXRyaXhXb3JsZCA9IHRoaXMubWF0cml4V29ybGQ7XG5cblx0XHRfbWVzaC5tYXRlcmlhbCA9IHRoaXMubWF0ZXJpYWw7XG5cdFx0X21lc2guZ2VvbWV0cnkgPSB0aGlzLmdlb21ldHJ5O1xuXG5cdFx0Y29uc3Qgb2xkQm91bmRzVHJlZSA9IF9tZXNoLmdlb21ldHJ5LmJvdW5kc1RyZWU7XG5cdFx0Y29uc3Qgb2xkRHJhd1JhbmdlID0gX21lc2guZ2VvbWV0cnkuZHJhd1JhbmdlO1xuXG5cdFx0aWYgKCBfbWVzaC5nZW9tZXRyeS5ib3VuZGluZ1NwaGVyZSA9PT0gbnVsbCApIHtcblxuXHRcdFx0X21lc2guZ2VvbWV0cnkuYm91bmRpbmdTcGhlcmUgPSBuZXcgU3BoZXJlKCk7XG5cblx0XHR9XG5cblx0XHQvLyBUT0RPOiBwcm92aWRlIG5ldyBtZXRob2QgdG8gZ2V0IGluc3RhbmNlcyBjb3VudCBpbnN0ZWFkIG9mICdkcmF3SW5mby5sZW5ndGgnXG5cdFx0Zm9yICggbGV0IGkgPSAwLCBsID0gZHJhd0luZm8ubGVuZ3RoOyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0aWYgKCAhIHRoaXMuZ2V0VmlzaWJsZUF0KCBpICkgKSB7XG5cblx0XHRcdFx0Y29udGludWU7XG5cblx0XHRcdH1cblxuXHRcdFx0Ly8gVE9ETzogdXNlIGdldEdlb21ldHJ5SW5kZXhcblx0XHRcdGNvbnN0IGdlb21ldHJ5SWQgPSBkcmF3SW5mb1sgaSBdLmdlb21ldHJ5SW5kZXg7XG5cblx0XHRcdF9tZXNoLmdlb21ldHJ5LmJvdW5kc1RyZWUgPSBib3VuZHNUcmVlc1sgZ2VvbWV0cnlJZCBdO1xuXG5cdFx0XHR0aGlzLmdldE1hdHJpeEF0KCBpLCBfbWVzaC5tYXRyaXhXb3JsZCApLnByZW11bHRpcGx5KCBtYXRyaXhXb3JsZCApO1xuXG5cdFx0XHRpZiAoICEgX21lc2guZ2VvbWV0cnkuYm91bmRzVHJlZSApIHtcblxuXHRcdFx0XHR0aGlzLmdldEJvdW5kaW5nQm94QXQoIGdlb21ldHJ5SWQsIF9tZXNoLmdlb21ldHJ5LmJvdW5kaW5nQm94ICk7XG5cdFx0XHRcdHRoaXMuZ2V0Qm91bmRpbmdTcGhlcmVBdCggZ2VvbWV0cnlJZCwgX21lc2guZ2VvbWV0cnkuYm91bmRpbmdTcGhlcmUgKTtcblxuXHRcdFx0XHRjb25zdCBkcmF3UmFuZ2UgPSBkcmF3UmFuZ2VzWyBnZW9tZXRyeUlkIF07XG5cdFx0XHRcdF9tZXNoLmdlb21ldHJ5LnNldERyYXdSYW5nZSggZHJhd1JhbmdlLnN0YXJ0LCBkcmF3UmFuZ2UuY291bnQgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRfbWVzaC5yYXljYXN0KCByYXljYXN0ZXIsIF9iYXRjaEludGVyc2VjdHMgKTtcblxuXHRcdFx0Zm9yICggbGV0IGogPSAwLCBsID0gX2JhdGNoSW50ZXJzZWN0cy5sZW5ndGg7IGogPCBsOyBqICsrICkge1xuXG5cdFx0XHRcdGNvbnN0IGludGVyc2VjdCA9IF9iYXRjaEludGVyc2VjdHNbIGogXTtcblx0XHRcdFx0aW50ZXJzZWN0Lm9iamVjdCA9IHRoaXM7XG5cdFx0XHRcdGludGVyc2VjdC5iYXRjaElkID0gaTtcblx0XHRcdFx0aW50ZXJzZWN0cy5wdXNoKCBpbnRlcnNlY3QgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRfYmF0Y2hJbnRlcnNlY3RzLmxlbmd0aCA9IDA7XG5cblx0XHR9XG5cblx0XHRfbWVzaC5nZW9tZXRyeS5ib3VuZHNUcmVlID0gb2xkQm91bmRzVHJlZTtcblx0XHRfbWVzaC5nZW9tZXRyeS5kcmF3UmFuZ2UgPSBvbGREcmF3UmFuZ2U7XG5cdFx0X21lc2gubWF0ZXJpYWwgPSBudWxsO1xuXHRcdF9tZXNoLmdlb21ldHJ5ID0gbnVsbDtcblxuXHR9IGVsc2Uge1xuXG5cdFx0X3JheWNhc3RGdW5jdGlvbnMuQmF0Y2hlZE1lc2guY2FsbCggdGhpcywgcmF5Y2FzdGVyLCBpbnRlcnNlY3RzICk7XG5cblx0fVxuXG59XG5cbi8qKlxuICogQSBwcmUtbWFkZSBCdWZmZXJHZW9tZXRyeSBleHRlbnNpb24gZnVuY3Rpb24gdGhhdCBidWlsZHMgYSBuZXcgQlZILCBhc3NpZ25zIGl0IHRvIGBib3VuZHNUcmVlYFxuICogZm9yIEJ1ZmZlckdlb21ldHJ5LCBhbmQgYXBwbGllcyB0aGUgbmV3IGluZGV4IGJ1ZmZlciB0byB0aGUgZ2VvbWV0cnkuIENvbXBhcmFibGUgdG9cbiAqIGBjb21wdXRlQm91bmRpbmdCb3hgIGFuZCBgY29tcHV0ZUJvdW5kaW5nU3BoZXJlYC5cbiAqXG4gKiBgYGBqc1xuICogVEhSRUUuQnVmZmVyR2VvbWV0cnkucHJvdG90eXBlLmNvbXB1dGVCb3VuZHNUcmVlID0gY29tcHV0ZUJvdW5kc1RyZWU7XG4gKiBgYGBcbiAqXG4gKiBAc2VjdGlvbiBFeHRlbnNpb24gVXRpbGl0aWVzXG4gKiBAcGFyYW0ge09iamVjdH0gW29wdGlvbnNdXG4gKiBAcmV0dXJucyB7R2VvbWV0cnlCVkh9XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlQm91bmRzVHJlZSggb3B0aW9ucyA9IHt9ICkge1xuXG5cdGNvbnN0IHsgdHlwZSA9IE1lc2hCVkggfSA9IG9wdGlvbnM7XG5cdHRoaXMuYm91bmRzVHJlZSA9IG5ldyB0eXBlKCB0aGlzLCBvcHRpb25zICk7XG5cdHJldHVybiB0aGlzLmJvdW5kc1RyZWU7XG5cbn1cblxuLyoqXG4gKiBBIEJ1ZmZlckdlb21ldHJ5IGV4dGVuc2lvbiBmdW5jdGlvbiB0aGF0IGRpc3Bvc2VzIG9mIHRoZSBCVkguXG4gKlxuICogYGBganNcbiAqIFRIUkVFLkJ1ZmZlckdlb21ldHJ5LnByb3RvdHlwZS5kaXNwb3NlQm91bmRzVHJlZSA9IGRpc3Bvc2VCb3VuZHNUcmVlO1xuICogYGBgXG4gKlxuICogQHNlY3Rpb24gRXh0ZW5zaW9uIFV0aWxpdGllc1xuICogQHJldHVybnMge3ZvaWR9XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBkaXNwb3NlQm91bmRzVHJlZSgpIHtcblxuXHR0aGlzLmJvdW5kc1RyZWUgPSBudWxsO1xuXG59XG5cbi8qKlxuICogRXF1aXZhbGVudCBvZiBgY29tcHV0ZUJvdW5kc1RyZWVgIGZvciBgQmF0Y2hlZE1lc2hgLiBDcmVhdGVzIHRoZVxuICogYEJhdGNoZWRNZXNoLmJvdW5kc1RyZWVzYCBhcnJheSBpZiBpdCBkb2VzIG5vdCBleGlzdC4gSWYgYGluZGV4YCBpcyBgLTFgXG4gKiBCVkhzIGZvciBhbGwgYXZhaWxhYmxlIGdlb21ldHJpZXMgYXJlIGdlbmVyYXRlZCBhbmQgdGhlIGZ1bGwgYXJyYXkgaXNcbiAqIHJldHVybmVkOyBvdGhlcndpc2Ugb25seSB0aGUgQlZIIGF0IHRoYXQgZ2VvbWV0cnkgaW5kZXggaXMgZ2VuZXJhdGVkIGFuZFxuICogcmV0dXJuZWQuXG4gKlxuICogYGBganNcbiAqIFRIUkVFLkJhdGNoZWRNZXNoLnByb3RvdHlwZS5jb21wdXRlQm91bmRzVHJlZSA9IGNvbXB1dGVCYXRjaGVkQm91bmRzVHJlZTtcbiAqIGBgYFxuICpcbiAqIEBzZWN0aW9uIEV4dGVuc2lvbiBVdGlsaXRpZXNcbiAqIEBwYXJhbSB7bnVtYmVyfSBbaW5kZXg9LTFdXG4gKiBAcGFyYW0ge09iamVjdH0gW29wdGlvbnNdXG4gKiBAcmV0dXJucyB7R2VvbWV0cnlCVkggfCBBcnJheTxHZW9tZXRyeUJWSD4gfCBudWxsfVxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUJhdGNoZWRCb3VuZHNUcmVlKCBpbmRleCA9IC0gMSwgb3B0aW9ucyA9IHt9ICkge1xuXG5cdGlmICggISBJU19SRVZJU0lPTl8xNjYgKSB7XG5cblx0XHR0aHJvdyBuZXcgRXJyb3IoICdCYXRjaGVkTWVzaDogVGhyZWUgcjE2NisgaXMgcmVxdWlyZWQgdG8gY29tcHV0ZSBib3VuZHMgdHJlZXMuJyApO1xuXG5cdH1cblxuXHRvcHRpb25zID0ge1xuXHRcdC4uLm9wdGlvbnMsXG5cdFx0cmFuZ2U6IG51bGxcblx0fTtcblxuXHRjb25zdCBkcmF3UmFuZ2VzID0gdGhpcy5fZHJhd1JhbmdlcyB8fCB0aGlzLl9nZW9tZXRyeUluZm87XG5cdGNvbnN0IGdlb21ldHJ5Q291bnQgPSB0aGlzLl9nZW9tZXRyeUNvdW50O1xuXHRpZiAoICEgdGhpcy5ib3VuZHNUcmVlcyApIHtcblxuXHRcdHRoaXMuYm91bmRzVHJlZXMgPSBuZXcgQXJyYXkoIGdlb21ldHJ5Q291bnQgKS5maWxsKCBudWxsICk7XG5cblx0fVxuXG5cdGNvbnN0IGJvdW5kc1RyZWVzID0gdGhpcy5ib3VuZHNUcmVlcztcblx0d2hpbGUgKCBib3VuZHNUcmVlcy5sZW5ndGggPCBnZW9tZXRyeUNvdW50ICkge1xuXG5cdFx0Ym91bmRzVHJlZXMucHVzaCggbnVsbCApO1xuXG5cdH1cblxuXHRpZiAoIGluZGV4IDwgMCApIHtcblxuXHRcdGZvciAoIGxldCBpID0gMDsgaSA8IGdlb21ldHJ5Q291bnQ7IGkgKysgKSB7XG5cblx0XHRcdG9wdGlvbnMucmFuZ2UgPSBkcmF3UmFuZ2VzWyBpIF07XG5cdFx0XHRib3VuZHNUcmVlc1sgaSBdID0gbmV3IE1lc2hCVkgoIHRoaXMuZ2VvbWV0cnksIG9wdGlvbnMgKTtcblxuXHRcdH1cblxuXHRcdHJldHVybiBib3VuZHNUcmVlcztcblxuXHR9IGVsc2Uge1xuXG5cdFx0aWYgKCBpbmRleCA8IGRyYXdSYW5nZXMubGVuZ3RoICkge1xuXG5cdFx0XHRvcHRpb25zLnJhbmdlID0gZHJhd1Jhbmdlc1sgaW5kZXggXTtcblx0XHRcdGJvdW5kc1RyZWVzWyBpbmRleCBdID0gbmV3IE1lc2hCVkgoIHRoaXMuZ2VvbWV0cnksIG9wdGlvbnMgKTtcblxuXHRcdH1cblxuXHRcdHJldHVybiBib3VuZHNUcmVlc1sgaW5kZXggXSB8fCBudWxsO1xuXG5cdH1cblxufVxuXG4vKipcbiAqIEVxdWl2YWxlbnQgb2YgYGRpc3Bvc2VCb3VuZHNUcmVlYCBmb3IgYEJhdGNoZWRNZXNoYC4gU2V0cyBlbnRyaWVzIGluXG4gKiBgQmF0Y2hlZE1lc2guYm91bmRzVHJlZXNgIHRvIGBudWxsYC4gSWYgYGluZGV4YCBpcyBgLTFgIGFsbCBCVkhzIGFyZVxuICogZGlzcG9zZWQ7IG90aGVyd2lzZSBvbmx5IHRoZSBCVkggYXQgdGhhdCBnZW9tZXRyeSBpbmRleCBpcyBkaXNwb3NlZC5cbiAqXG4gKiBgYGBqc1xuICogVEhSRUUuQmF0Y2hlZE1lc2gucHJvdG90eXBlLmRpc3Bvc2VCb3VuZHNUcmVlID0gZGlzcG9zZUJhdGNoZWRCb3VuZHNUcmVlO1xuICogYGBgXG4gKlxuICogQHNlY3Rpb24gRXh0ZW5zaW9uIFV0aWxpdGllc1xuICogQHBhcmFtIHtudW1iZXJ9IFtpbmRleD0tMV1cbiAqIEByZXR1cm5zIHt2b2lkfVxuICovXG5leHBvcnQgZnVuY3Rpb24gZGlzcG9zZUJhdGNoZWRCb3VuZHNUcmVlKCBpbmRleCA9IC0gMSApIHtcblxuXHRpZiAoIGluZGV4IDwgMCApIHtcblxuXHRcdHRoaXMuYm91bmRzVHJlZXMuZmlsbCggbnVsbCApO1xuXG5cdH0gZWxzZSB7XG5cblx0XHRpZiAoIGluZGV4IDwgdGhpcy5ib3VuZHNUcmVlcy5sZW5ndGggKSB7XG5cblx0XHRcdHRoaXMuYm91bmRzVHJlZXNbIGluZGV4IF0gPSBudWxsO1xuXG5cdFx0fVxuXG5cdH1cblxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgdHlwZSB7IERpc3BhdGNoT3V0Y29tZSwgTGF0TG9uLCBNaXNzaW9uLCBSZXNjdWVIdWIgfSBmcm9tICcuL3R5cGVzLmpzJztcblxuZXhwb3J0IGNvbnN0IEdMT0JFX1JBRElVUyA9IDUuMDtcbmNvbnN0IERFRzJSQUQgPSBNYXRoLlBJIC8gMTgwO1xuY29uc3QgUkFEMkRFRyA9IDE4MCAvIE1hdGguUEk7XG5cbi8qKlxuICogQ29udmVydHMgKGxhdCwgbG9uKSBpbiBkZWdyZWVzIHRvIGEgM0QgcG9pbnQgb24gYSBzcGhlcmUgb2YgZ2l2ZW4gcmFkaXVzLlxuICogTWF0Y2hlcyBUaHJlZS5qcyBTcGhlcmVHZW9tZXRyeSBlcXVpcmVjdGFuZ3VsYXIgVVYgbWFwcGluZyBleGFjdGx5OlxuICogICB1ID0gKGxvbiArIDE4MCkgLyAzNjAsIHYgPSAobGF0ICsgOTApIC8gMTgwXG4gKiAgIHggPSAgUiAqIGNvcyhsYXQpICogY29zKGxvbilcbiAqICAgeSA9ICBSICogc2luKGxhdClcbiAqICAgeiA9IC1SICogY29zKGxhdCkgKiBzaW4obG9uKVxuICovXG5leHBvcnQgZnVuY3Rpb24gbGF0TG9uVG9WZWMzKGxhdDogbnVtYmVyLCBsb246IG51bWJlciwgcmFkaXVzID0gR0xPQkVfUkFESVVTKTogVEhSRUUuVmVjdG9yMyB7XG4gIGNvbnN0IGxhdFIgPSBsYXQgKiBERUcyUkFEO1xuICBjb25zdCBsb25SID0gbG9uICogREVHMlJBRDtcbiAgY29uc3QgY29zTGF0ID0gTWF0aC5jb3MobGF0Uik7XG4gIHJldHVybiBuZXcgVEhSRUUuVmVjdG9yMyhcbiAgICByYWRpdXMgKiBjb3NMYXQgKiBNYXRoLmNvcyhsb25SKSxcbiAgICByYWRpdXMgKiBNYXRoLnNpbihsYXRSKSxcbiAgICAtcmFkaXVzICogY29zTGF0ICogTWF0aC5zaW4obG9uUilcbiAgKTtcbn1cblxuLyoqXG4gKiBJbnZlcnNlIG9mIGxhdExvblRvVmVjMzogY29udmVydHMgYW55IDNEIHBvaW50IG9uL25lYXIgdGhlIGdsb2JlIHRvIChsYXQsIGxvbikgaW4gZGVncmVlcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHZlYzNUb0xhdExvbih2OiBUSFJFRS5WZWN0b3IzKTogTGF0TG9uIHtcbiAgY29uc3QgbGVuID0gdi5sZW5ndGgoKTtcbiAgaWYgKGxlbiA8IDFlLTYpIHJldHVybiB7IGxhdDogMCwgbG9uOiAwIH07XG4gIGNvbnN0IGxhdCA9IE1hdGguYXNpbihUSFJFRS5NYXRoVXRpbHMuY2xhbXAodi55IC8gbGVuLCAtMSwgMSkpICogUkFEMkRFRztcbiAgY29uc3QgbG9uID0gTWF0aC5hdGFuMigtdi56LCB2LngpICogUkFEMkRFRztcbiAgcmV0dXJuIHsgbGF0LCBsb24gfTtcbn1cblxuLyoqXG4gKiBHcmVhdC1jaXJjbGUgYW5ndWxhciBkaXN0YW5jZSBpbiBkZWdyZWVzIGJldHdlZW4gdHdvIGxhdC9sb24gcG9pbnRzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZ3JlYXRDaXJjbGVEaXN0YW5jZURlZyhhOiBMYXRMb24sIGI6IExhdExvbik6IG51bWJlciB7XG4gIGNvbnN0IHZhID0gbGF0TG9uVG9WZWMzKGEubGF0LCBhLmxvbiwgMSk7XG4gIGNvbnN0IHZiID0gbGF0TG9uVG9WZWMzKGIubGF0LCBiLmxvbiwgMSk7XG4gIGNvbnN0IGRvdCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCh2YS5kb3QodmIpLCAtMSwgMSk7XG4gIHJldHVybiBNYXRoLmFjb3MoZG90KSAqIFJBRDJERUc7XG59XG5cbi8qKlxuICogR2VuZXJhdGVzIGVsZXZhdGVkIGdyZWF0LWNpcmNsZSBhcmMgcG9pbnRzIGJldHdlZW4gdHdvIGNvb3JkaW5hdGVzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZ3JlYXRDaXJjbGVBcmNQb2ludHMoXG4gIGZyb206IExhdExvbixcbiAgdG86IExhdExvbixcbiAgc2VnbWVudHMgPSA0OCxcbiAgYmFzZVJhZGl1cyA9IEdMT0JFX1JBRElVUyArIDAuMDYsXG4gIG1heExpZnQgPSAxLjE1XG4pOiBUSFJFRS5WZWN0b3IzW10ge1xuICBjb25zdCB2YSA9IGxhdExvblRvVmVjMyhmcm9tLmxhdCwgZnJvbS5sb24sIDEpLm5vcm1hbGl6ZSgpO1xuICBjb25zdCB2YiA9IGxhdExvblRvVmVjMyh0by5sYXQsIHRvLmxvbiwgMSkubm9ybWFsaXplKCk7XG4gIGNvbnN0IG9tZWdhID0gTWF0aC5hY29zKFRIUkVFLk1hdGhVdGlscy5jbGFtcCh2YS5kb3QodmIpLCAtMSwgMSkpO1xuICBjb25zdCBzaW5PbWVnYSA9IE1hdGguc2luKG9tZWdhKTtcbiAgY29uc3QgbGlmdCA9IE1hdGgubWluKG1heExpZnQsIDAuMjUgKyAob21lZ2EgLyBNYXRoLlBJKSAqIG1heExpZnQpO1xuXG4gIGNvbnN0IHB0czogVEhSRUUuVmVjdG9yM1tdID0gW107XG4gIGZvciAobGV0IGkgPSAwOyBpIDw9IHNlZ21lbnRzOyBpKyspIHtcbiAgICBjb25zdCB0ID0gaSAvIHNlZ21lbnRzO1xuICAgIGxldCBkaXI6IFRIUkVFLlZlY3RvcjM7XG4gICAgaWYgKHNpbk9tZWdhIDwgMWUtNCkge1xuICAgICAgZGlyID0gdmEuY2xvbmUoKS5sZXJwKHZiLCB0KS5ub3JtYWxpemUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgczAgPSBNYXRoLnNpbigoMSAtIHQpICogb21lZ2EpIC8gc2luT21lZ2E7XG4gICAgICBjb25zdCBzMSA9IE1hdGguc2luKHQgKiBvbWVnYSkgLyBzaW5PbWVnYTtcbiAgICAgIGRpciA9IHZhLmNsb25lKCkubXVsdGlwbHlTY2FsYXIoczApLmFkZFNjYWxlZFZlY3Rvcih2YiwgczEpLm5vcm1hbGl6ZSgpO1xuICAgIH1cbiAgICBjb25zdCBhbHRpdHVkZSA9IGJhc2VSYWRpdXMgKyBNYXRoLnNpbihNYXRoLlBJICogdCkgKiBsaWZ0O1xuICAgIHB0cy5wdXNoKGRpci5tdWx0aXBseVNjYWxhcihhbHRpdHVkZSkpO1xuICB9XG4gIHJldHVybiBwdHM7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRMYXQobGF0OiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCByb3VuZGVkID0gTWF0aC5yb3VuZChNYXRoLmFicyhsYXQpKTtcbiAgaWYgKHJvdW5kZWQgPT09IDApIHJldHVybiAnMFx1MDBCMCBFUSc7XG4gIHJldHVybiBgJHtyb3VuZGVkfVx1MDBCMCAke2xhdCA+PSAwID8gJ04nIDogJ1MnfWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRMb24obG9uOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCByb3VuZGVkID0gTWF0aC5yb3VuZChNYXRoLmFicyhsb24pKTtcbiAgaWYgKHJvdW5kZWQgPT09IDApIHJldHVybiAnMFx1MDBCMCBQTSc7XG4gIGlmIChyb3VuZGVkID09PSAxODApIHJldHVybiAnMTgwXHUwMEIwJztcbiAgcmV0dXJuIGAke3JvdW5kZWR9XHUwMEIwICR7bG9uID49IDAgPyAnRScgOiAnVyd9YDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdENvb3JkcyhsYXQ6IG51bWJlciwgbG9uOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBsYSA9IE1hdGgucm91bmQoTWF0aC5hYnMobGF0KSk7XG4gIGNvbnN0IGxvID0gTWF0aC5yb3VuZChNYXRoLmFicyhsb24pKTtcbiAgY29uc3QgbnMgPSBsYXQgPj0gMCA/ICdOJyA6ICdTJztcbiAgY29uc3QgZXcgPSBsb24gPj0gMCA/ICdFJyA6ICdXJztcbiAgcmV0dXJuIGAke2xhfVx1MDBCMCAke25zfSwgJHtsb31cdTAwQjAgJHtld31gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZmluZE5lYXJlc3RIdWIodGFyZ2V0OiBMYXRMb24pOiBSZXNjdWVIdWIge1xuICBsZXQgYmVzdCA9IFJFU0NVRV9IVUJTWzBdO1xuICBsZXQgYmVzdERpc3QgPSBJbmZpbml0eTtcbiAgZm9yIChjb25zdCBodWIgb2YgUkVTQ1VFX0hVQlMpIHtcbiAgICBjb25zdCBkID0gZ3JlYXRDaXJjbGVEaXN0YW5jZURlZyhodWIsIHRhcmdldCk7XG4gICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgYmVzdCA9IGh1YjtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGJlc3Q7XG59XG5cbi8qKlxuICogRXZhbHVhdGVzIGEgcGxheWVyJ3MgcGlubmVkIGNvb3JkaW5hdGUgYWdhaW5zdCB0aGUgbWlzc2lvbiB0YXJnZXQgYW5kXG4gKiBkZXRlY3RzIE4vUyBvciBFL1cgaGVtaXNwaGVyZSBzd2FwcyBmb3IgY2xlYXIgZWR1Y2F0aW9uYWwgZmVlZGJhY2suXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZURpc3BhdGNoKFxuICBwaW46IExhdExvbixcbiAgbWlzc2lvbjogTWlzc2lvbixcbiAgc3RyZWFrOiBudW1iZXJcbik6IERpc3BhdGNoT3V0Y29tZSB7XG4gIGNvbnN0IGRpc3QgPSBncmVhdENpcmNsZURpc3RhbmNlRGVnKHBpbiwgeyBsYXQ6IG1pc3Npb24ubGF0LCBsb246IG1pc3Npb24ubG9uIH0pO1xuICBjb25zdCB0YXJnZXROID0gbWlzc2lvbi5sYXQgPj0gMDtcbiAgY29uc3QgdGFyZ2V0RSA9IG1pc3Npb24ubG9uID49IDA7XG4gIGNvbnN0IHBpbk4gPSBwaW4ubGF0ID49IDA7XG4gIGNvbnN0IHBpbkUgPSBwaW4ubG9uID49IDA7XG5cbiAgY29uc3QgbGF0TWVhbmluZ2Z1bCA9IE1hdGguYWJzKG1pc3Npb24ubGF0KSA+PSA2O1xuICBjb25zdCBsb25NZWFuaW5nZnVsID0gTWF0aC5hYnMobWlzc2lvbi5sb24pID49IDYgJiYgTWF0aC5hYnMobWlzc2lvbi5sb24pIDw9IDE3NDtcblxuICBjb25zdCBzd2FwcGVkTlMgPSBsYXRNZWFuaW5nZnVsICYmIHRhcmdldE4gIT09IHBpbk47XG4gIGNvbnN0IHN3YXBwZWRFVyA9IGxvbk1lYW5pbmdmdWwgJiYgdGFyZ2V0RSAhPT0gcGluRTtcblxuICBpZiAoZGlzdCA8PSBtaXNzaW9uLnRvbGVyYW5jZURlZyAmJiAhc3dhcHBlZE5TICYmICFzd2FwcGVkRVcpIHtcbiAgICBjb25zdCBwcmVjaXNpb25Cb251cyA9IE1hdGgucm91bmQoTWF0aC5tYXgoMCwgMSAtIGRpc3QgLyBtaXNzaW9uLnRvbGVyYW5jZURlZykgKiA1MCk7XG4gICAgY29uc3Qgc3RyZWFrQm9udXMgPSBNYXRoLm1pbihzdHJlYWssIDYpICogMjU7XG4gICAgY29uc3QgcG9pbnRzID0gMTAwICsgcHJlY2lzaW9uQm9udXMgKyBzdHJlYWtCb251cztcbiAgICBjb25zdCBmdWVsRGVsdGEgPSBzdHJlYWsgPj0gMiA/IDUgOiAwO1xuICAgIGNvbnN0IHRhZyA9IGRpc3QgPD0gMy41ID8gJ1BJTlBPSU5UIFJFU0NVRSEnIDogJ1RBUkdFVCBSRVNDVUVEISc7XG4gICAgcmV0dXJuIHtcbiAgICAgIHN1Y2Nlc3M6IHRydWUsXG4gICAgICBkaXN0YW5jZURlZzogZGlzdCxcbiAgICAgIHN3YXBwZWROUzogZmFsc2UsXG4gICAgICBzd2FwcGVkRVc6IGZhbHNlLFxuICAgICAgcG9pbnRzQXdhcmRlZDogcG9pbnRzLFxuICAgICAgZnVlbERlbHRhLFxuICAgICAgbWVzc2FnZTogYCR7dGFnfSArJHtwb2ludHN9IHB0cyR7ZnVlbERlbHRhID4gMCA/ICcgKCs1JSBGdWVsKScgOiAnJ31gLFxuICAgIH07XG4gIH1cblxuICBjb25zdCBmdWVsUGVuYWx0eSA9IG1pc3Npb24uaWQgPT09IDEgPyAtMjAgOiAtMjU7XG4gIGxldCBtZXNzYWdlID0gJyc7XG4gIGlmIChzd2FwcGVkTlMgJiYgc3dhcHBlZEVXKSB7XG4gICAgbWVzc2FnZSA9IGBXUk9ORyBIRU1JU1BIRVJFUyEgU2VudCB0byAke3Bpbk4gPyAnTm9ydGgnIDogJ1NvdXRoJ30vJHtwaW5FID8gJ0Vhc3QnIDogJ1dlc3QnfSBpbnN0ZWFkIG9mICR7dGFyZ2V0TiA/ICdOb3J0aCcgOiAnU291dGgnfS8ke3RhcmdldEUgPyAnRWFzdCcgOiAnV2VzdCd9ICgke2Z1ZWxQZW5hbHR5fSUgRnVlbClgO1xuICB9IGVsc2UgaWYgKHN3YXBwZWROUykge1xuICAgIG1lc3NhZ2UgPSBgV1JPTkcgSEVNSVNQSEVSRSEgU2VudCAke3Bpbk4gPyAnTk9SVEgnIDogJ1NPVVRIJ30gb2YgRXF1YXRvciBpbnN0ZWFkIG9mICR7dGFyZ2V0TiA/ICdOT1JUSCcgOiAnU09VVEgnfSAoJHtmdWVsUGVuYWx0eX0lIEZ1ZWwpYDtcbiAgfSBlbHNlIGlmIChzd2FwcGVkRVcpIHtcbiAgICBtZXNzYWdlID0gYFdST05HIEhFTUlTUEhFUkUhIFNlbnQgJHtwaW5FID8gJ0VBU1QnIDogJ1dFU1QnfSBvZiBQcmltZSBNZXJpZGlhbiBpbnN0ZWFkIG9mICR7dGFyZ2V0RSA/ICdFQVNUJyA6ICdXRVNUJ30gKCR7ZnVlbFBlbmFsdHl9JSBGdWVsKWA7XG4gIH0gZWxzZSB7XG4gICAgbWVzc2FnZSA9IGBPRkYgVEFSR0VUIGJ5ICR7TWF0aC5yb3VuZChkaXN0KX1cdTAwQjAgXHUyMDE0IENoZWNrIHRoZSBncmlkIGxpbmVzIGFuZCByZS1waW4gKCR7ZnVlbFBlbmFsdHl9JSBGdWVsKWA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgIGRpc3RhbmNlRGVnOiBkaXN0LFxuICAgIHN3YXBwZWROUyxcbiAgICBzd2FwcGVkRVcsXG4gICAgcG9pbnRzQXdhcmRlZDogMCxcbiAgICBmdWVsRGVsdGE6IGZ1ZWxQZW5hbHR5LFxuICAgIG1lc3NhZ2UsXG4gIH07XG59XG5cbmV4cG9ydCBjb25zdCBSRVNDVUVfSFVCUzogUmVzY3VlSHViW10gPSBbXG4gIHsgaWQ6ICdhem9yZXMnLCBuYW1lOiAnQXpvcmVzIEJhc2UnLCBsYXQ6IDM4LCBsb246IC0yNyB9LFxuICB7IGlkOiAnc2luZ2Fwb3JlJywgbmFtZTogJ1NpbmdhcG9yZSBIdWInLCBsYXQ6IDIsIGxvbjogMTA0IH0sXG4gIHsgaWQ6ICdob25vbHVsdScsIG5hbWU6ICdQYWNpZmljIEJhc2UnLCBsYXQ6IDIxLCBsb246IC0xNTggfSxcbiAgeyBpZDogJ2NhcGV0b3duJywgbmFtZTogJ0NhcGUgU3RhdGlvbicsIGxhdDogLTM0LCBsb246IDE4IH0sXG4gIHsgaWQ6ICdhdWNrbGFuZCcsIG5hbWU6ICdUYXNtYW4gQmFzZScsIGxhdDogLTM3LCBsb246IDE3NSB9LFxuICB7IGlkOiAncmV5a2phdmlrJywgbmFtZTogJ0FyY3RpYyBCYXNlJywgbGF0OiA2NCwgbG9uOiAtMjIgfSxcbl07XG5cbmludGVyZmFjZSBNaXNzaW9uVGVtcGxhdGUge1xuICB2ZXNzZWw6IHN0cmluZztcbiAgcmVnaW9uOiBzdHJpbmc7XG4gIGxhdDogbnVtYmVyO1xuICBsb246IG51bWJlcjtcbiAgbWFyaXRpbWU6IGJvb2xlYW47XG4gIHR1dG9yaWFsSGludD86IHN0cmluZztcbn1cblxuY29uc3QgQ1VSQVRFRF9NSVNTSU9OUzogTWlzc2lvblRlbXBsYXRlW10gPSBbXG4gIC8vIENhbGwgMTogR2VudGxlIGludHJvIG5lYXIgRXF1YXRvciAmIFByaW1lIE1lcmlkaWFuXG4gIHtcbiAgICB2ZXNzZWw6ICdXZWF0aGVyIEJhbGxvb24nLFxuICAgIHJlZ2lvbjogJ1dlc3QgQWZyaWNhbiBDb2FzdCcsXG4gICAgbGF0OiAxNSxcbiAgICBsb246IDE1LFxuICAgIG1hcml0aW1lOiBmYWxzZSxcbiAgICB0dXRvcmlhbEhpbnQ6ICdUcmFjZSAxNVx1MDBCMCBOb3J0aCBvZiB0aGUgZ29sZCBFcXVhdG9yLCB0aGVuIDE1XHUwMEIwIEVhc3Qgb2YgdGhlIHJvc2UgUHJpbWUgTWVyaWRpYW4uJyxcbiAgfSxcbiAgLy8gQ2FsbCAyOiBOb3J0aC1XZXN0IGhlbWlzcGhlcmVcbiAge1xuICAgIHZlc3NlbDogJ1Jlc2VhcmNoIFBsYW5lJyxcbiAgICByZWdpb246ICdOb3J0aCBBdGxhbnRpYycsXG4gICAgbGF0OiAzMCxcbiAgICBsb246IC00NSxcbiAgICBtYXJpdGltZTogZmFsc2UsXG4gICAgdHV0b3JpYWxIaW50OiAnTm9ydGggb2YgdGhlIEVxdWF0b3IsIFdlc3QgKGxlZnQpIG9mIHRoZSBQcmltZSBNZXJpZGlhbi4nLFxuICB9LFxuICAvLyBDYWxsIDM6IFNvdXRoLUVhc3QgaGVtaXNwaGVyZVxuICB7XG4gICAgdmVzc2VsOiAnQ2FyZ28gVmVzc2VsJyxcbiAgICByZWdpb246ICdJbmRpYW4gT2NlYW4nLFxuICAgIGxhdDogLTMwLFxuICAgIGxvbjogOTAsXG4gICAgbWFyaXRpbWU6IHRydWUsXG4gIH0sXG4gIC8vIENhbGwgNDogU291dGgtV2VzdCBoZW1pc3BoZXJlXG4gIHtcbiAgICB2ZXNzZWw6ICdTYWlsaW5nIFlhY2h0JyxcbiAgICByZWdpb246ICdTb3V0aCBBdGxhbnRpYycsXG4gICAgbGF0OiAtMjMsXG4gICAgbG9uOiAtNDMsXG4gICAgbWFyaXRpbWU6IHRydWUsXG4gIH0sXG4gIC8vIENhbGwgNTogQ2xhc3NpYyBwcm9tcHQgY29vcmRpbmF0ZXMgKFRva3lvIEJheSlcbiAge1xuICAgIHZlc3NlbDogJ0NhcmdvIFZlc3NlbCcsXG4gICAgcmVnaW9uOiAnVG9reW8gQmF5IEFwcHJvYWNoJyxcbiAgICBsYXQ6IDM1LFxuICAgIGxvbjogMTM5LFxuICAgIG1hcml0aW1lOiB0cnVlLFxuICB9LFxuICAvLyBDYWxsIDY6IEFuZGFtYW4gU2VhIChmcm9tIHByb21wdClcbiAge1xuICAgIHZlc3NlbDogJ0Zpc2hpbmcgVHJhd2xlcicsXG4gICAgcmVnaW9uOiAnQW5kYW1hbiBTZWEnLFxuICAgIGxhdDogMTYsXG4gICAgbG9uOiA5NixcbiAgICBtYXJpdGltZTogdHJ1ZSxcbiAgfSxcbiAgLy8gQ2FsbCA3OiBQYWNpZmljIENvYXN0IE5XXG4gIHtcbiAgICB2ZXNzZWw6ICdTdXJ2ZXkgU2VhcGxhbmUnLFxuICAgIHJlZ2lvbjogJ0Vhc3Rlcm4gUGFjaWZpYycsXG4gICAgbGF0OiAzOCxcbiAgICBsb246IC0xMjIsXG4gICAgbWFyaXRpbWU6IGZhbHNlLFxuICB9LFxuICAvLyBDYWxsIDg6IFN5ZG5leSAvIFRhc21hbiBTZWEgU0VcbiAge1xuICAgIHZlc3NlbDogJ0NhdGFtYXJhbicsXG4gICAgcmVnaW9uOiAnVGFzbWFuIFNlYScsXG4gICAgbGF0OiAtMzQsXG4gICAgbG9uOiAxNTEsXG4gICAgbWFyaXRpbWU6IHRydWUsXG4gIH0sXG4gIC8vIENhbGwgOTogUGVydSBUcmVuY2ggU1dcbiAge1xuICAgIHZlc3NlbDogJ09jZWFuIEJ1b3kgVGVuZGVyJyxcbiAgICByZWdpb246ICdTb3V0aGVhc3QgUGFjaWZpYycsXG4gICAgbGF0OiAtMTIsXG4gICAgbG9uOiAtNzcsXG4gICAgbWFyaXRpbWU6IHRydWUsXG4gIH0sXG4gIC8vIENhbGwgMTA6IENhcGUgb2YgR29vZCBIb3BlIFNFXG4gIHtcbiAgICB2ZXNzZWw6ICdDb250YWluZXIgU2hpcCcsXG4gICAgcmVnaW9uOiAnQ2FwZSBBZ3VsaGFzJyxcbiAgICBsYXQ6IC0zNSxcbiAgICBsb246IDIwLFxuICAgIG1hcml0aW1lOiB0cnVlLFxuICB9LFxuICAvLyBDYWxsIDExOiBNaWQtUGFjaWZpYyBOV1xuICB7XG4gICAgdmVzc2VsOiAnQ2hhcnRlciBTZWFwbGFuZScsXG4gICAgcmVnaW9uOiAnQ2VudHJhbCBQYWNpZmljJyxcbiAgICBsYXQ6IDIxLFxuICAgIGxvbjogLTE1OCxcbiAgICBtYXJpdGltZTogZmFsc2UsXG4gIH0sXG4gIC8vIENhbGwgMTI6IE5vcnRoIEF0bGFudGljIEhpZ2ggTGF0XG4gIHtcbiAgICB2ZXNzZWw6ICdJY2VicmVha2VyIFN1cHBvcnQnLFxuICAgIHJlZ2lvbjogJ0Rlbm1hcmsgU3RyYWl0JyxcbiAgICBsYXQ6IDYwLFxuICAgIGxvbjogLTMwLFxuICAgIG1hcml0aW1lOiB0cnVlLFxuICB9LFxuICAvLyBDYWxsIDEzOiBBcmFiaWFuIFNlYSBORVxuICB7XG4gICAgdmVzc2VsOiAnU3VwcGx5IFRhbmtlcicsXG4gICAgcmVnaW9uOiAnQXJhYmlhbiBTZWEnLFxuICAgIGxhdDogMTgsXG4gICAgbG9uOiA2NSxcbiAgICBtYXJpdGltZTogdHJ1ZSxcbiAgfSxcbiAgLy8gQ2FsbCAxNDogU291dGhlcm4gT2NlYW4gU1dcbiAge1xuICAgIHZlc3NlbDogJ0V4cGVkaXRpb24gQ3JhZnQnLFxuICAgIHJlZ2lvbjogJ0RyYWtlIFBhc3NhZ2UnLFxuICAgIGxhdDogLTU0LFxuICAgIGxvbjogLTY2LFxuICAgIG1hcml0aW1lOiB0cnVlLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZU1pc3Npb24oY2FsbE51bWJlcjogbnVtYmVyKTogTWlzc2lvbiB7XG4gIGxldCB0cGw6IE1pc3Npb25UZW1wbGF0ZTtcbiAgaWYgKGNhbGxOdW1iZXIgPD0gQ1VSQVRFRF9NSVNTSU9OUy5sZW5ndGgpIHtcbiAgICB0cGwgPSBDVVJBVEVEX01JU1NJT05TW2NhbGxOdW1iZXIgLSAxXTtcbiAgfSBlbHNlIHtcbiAgICAvLyBFbmRsZXNzIHByb2NlZHVyYWwgc2hpZnRzIGFjcm9zcyBhbGwgNCBoZW1pc3BoZXJlc1xuICAgIGNvbnN0IGlkeCA9IChjYWxsTnVtYmVyIC0gMSkgJSBDVVJBVEVEX01JU1NJT05TLmxlbmd0aDtcbiAgICBjb25zdCBiYXNlID0gQ1VSQVRFRF9NSVNTSU9OU1tpZHhdO1xuICAgIGNvbnN0IGppdHRlckxhdCA9ICgoY2FsbE51bWJlciAqIDE3KSAlIDE1KSAtIDc7XG4gICAgY29uc3Qgaml0dGVyTG9uID0gKChjYWxsTnVtYmVyICogMjkpICUgMjEpIC0gMTA7XG4gICAgdHBsID0ge1xuICAgICAgLi4uYmFzZSxcbiAgICAgIGxhdDogVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGJhc2UubGF0ICsgaml0dGVyTGF0LCAtNjUsIDY1KSxcbiAgICAgIGxvbjogVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGJhc2UubG9uICsgaml0dGVyTG9uLCAtMTY1LCAxNjUpLFxuICAgICAgdHV0b3JpYWxIaW50OiB1bmRlZmluZWQsXG4gICAgfTtcbiAgfVxuXG4gIC8vIEdlbnRsZSB0b2xlcmFuY2Ugb24gQ2FsbCAxLTIsIHRpZ2h0ZW5pbmcgZ3JhZHVhbGx5XG4gIGNvbnN0IHRvbGVyYW5jZURlZyA9IGNhbGxOdW1iZXIgPT09IDEgPyAxMiA6IGNhbGxOdW1iZXIgPD0gMyA/IDEwIDogY2FsbE51bWJlciA8PSA2ID8gOC41IDogNy41O1xuICBjb25zdCBoYXNGb2cgPSBjYWxsTnVtYmVyID49IDQgJiYgY2FsbE51bWJlciAlIDIgPT09IDA7XG4gIGNvbnN0IGhhc0N1cnJlbnQgPSBjYWxsTnVtYmVyID49IDUgJiYgdHBsLm1hcml0aW1lICYmIGNhbGxOdW1iZXIgJSAyID09PSAxO1xuXG4gIC8vIEdlbnRsZSBvY2VhbiBjdXJyZW50IGRyaWZ0IChhYm91dCAwLjM1IGRlZy9zZWMgYWZ0ZXIgaW5pdGlhbCBncmFjZSB3aW5kb3cpXG4gIGNvbnN0IGRyaWZ0U2lnbkxhdCA9IGNhbGxOdW1iZXIgJSA0IDwgMiA/IDEgOiAtMTtcbiAgY29uc3QgZHJpZnRTaWduTG9uID0gY2FsbE51bWJlciAlIDMgPT09IDAgPyAtMSA6IDE7XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogY2FsbE51bWJlcixcbiAgICBjYWxsc2lnbjogYFNBUi0ke1N0cmluZyhjYWxsTnVtYmVyKS5wYWRTdGFydCgyLCAnMCcpfWAsXG4gICAgdmVzc2VsOiBgJHt0cGwudmVzc2VsfSBcdTIwMTQgJHt0cGwucmVnaW9ufWAsXG4gICAgcmVnaW9uOiB0cGwucmVnaW9uLFxuICAgIGxhdDogdHBsLmxhdCxcbiAgICBsb246IHRwbC5sb24sXG4gICAgYmFzZUxhdDogdHBsLmxhdCxcbiAgICBiYXNlTG9uOiB0cGwubG9uLFxuICAgIHRvbGVyYW5jZURlZyxcbiAgICBoYXNGb2csXG4gICAgaGFzQ3VycmVudCxcbiAgICBkcmlmdExhdFBlclNlYzogaGFzQ3VycmVudCA/IGRyaWZ0U2lnbkxhdCAqIDAuMjggOiAwLFxuICAgIGRyaWZ0TG9uUGVyU2VjOiBoYXNDdXJyZW50ID8gZHJpZnRTaWduTG9uICogMC4zNiA6IDAsXG4gICAgdHV0b3JpYWxIaW50OiB0cGwudHV0b3JpYWxIaW50LFxuICB9O1xufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEdMVEZMb2FkZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvbG9hZGVycy9HTFRGTG9hZGVyLmpzJztcbmltcG9ydCB7XG4gIEdMT0JFX1JBRElVUyxcbiAgZ3JlYXRDaXJjbGVBcmNQb2ludHMsXG4gIGdyZWF0Q2lyY2xlRGlzdGFuY2VEZWcsXG4gIGxhdExvblRvVmVjMyxcbiAgUkVTQ1VFX0hVQlMsXG59IGZyb20gJy4vZ2VvLmpzJztcbmltcG9ydCB0eXBlIHsgTGF0TG9uLCBNaXNzaW9uLCBSZXNjdWVIdWIgfSBmcm9tICcuL3R5cGVzLmpzJztcblxuY29uc3QgREVHMlJBRCA9IE1hdGguUEkgLyAxODA7XG5cbmV4cG9ydCBpbnRlcmZhY2UgRmxpZ2h0QW5pbWF0aW9uIHtcbiAgYWN0aXZlOiBib29sZWFuO1xuICBmcm9tOiBMYXRMb247XG4gIHRvOiBMYXRMb247XG4gIHBvaW50czogVEhSRUUuVmVjdG9yM1tdO1xuICBlbGFwc2VkOiBudW1iZXI7XG4gIGR1cmF0aW9uOiBudW1iZXI7XG4gIHN1Y2Nlc3M6IGJvb2xlYW47XG4gIGFycml2ZWQ6IGJvb2xlYW47XG4gIGxpbmdlckVsYXBzZWQ6IG51bWJlcjtcbiAgb25BcnJpdmU/OiAoKSA9PiB2b2lkO1xuICBvbkNvbXBsZXRlPzogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIEZvZ1BhdGNoIHtcbiAgc3ByaXRlOiBUSFJFRS5TcHJpdGU7XG4gIGxhdDogbnVtYmVyO1xuICBsb246IG51bWJlcjtcbiAgYmFzZU9wYWNpdHk6IG51bWJlcjtcbiAgY3VycmVudE9wYWNpdHk6IG51bWJlcjtcbiAgc2Nhbm5lZFRpbWVyOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBHbG9iZVdvcmxkIHtcbiAgcmVhZG9ubHkgcm9vdCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICByZWFkb25seSBnbG9iZU1lc2g6IFRIUkVFLk1lc2g7XG4gIHJlYWRvbmx5IHRleHR1cmVzVG9XYXJtdXA6IFRIUkVFLlRleHR1cmVbXSA9IFtdO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWFydGhNYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICBwcml2YXRlIHJlYWRvbmx5IHJldGljbGVHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IHBpbkdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgYWN0aXZlTGF0UmluZzogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSByZWFkb25seSBhY3RpdmVMb25BcmM6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgcmVhZG9ubHkgZXF1YXRvck1lc2g6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgcmVhZG9ubHkgcHJpbWVNZXJpZGlhbk1lc2g6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgcmVhZG9ubHkgcGxhbmVHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHBsYW5lUHJvcHM6IFRIUkVFLk9iamVjdDNEW10gPSBbXTtcbiAgcHJpdmF0ZSByZWFkb25seSBmbGlnaHRBcmNHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IHBpbmdHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IHBpbmdSaW5nOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIHJlYWRvbmx5IHdyb25nRmxhcmVHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IGZvZ0dyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3VycmVudEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgYmV6ZWxHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuXG4gIHByaXZhdGUgZm9nUGF0Y2hlczogRm9nUGF0Y2hbXSA9IFtdO1xuICBwcml2YXRlIHBpbmdUaW1lciA9IDA7XG4gIHByaXZhdGUgcGluZ0lzU3VjY2VzcyA9IHRydWU7XG4gIHByaXZhdGUgd3JvbmdGbGFyZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBlcXVhdG9yUHVsc2UgPSAwO1xuICBwcml2YXRlIHByaW1lUHVsc2UgPSAwO1xuICBwcml2YXRlIHBhdHJvbEFuZ2xlID0gMDtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBmbGlnaHQ6IEZsaWdodEFuaW1hdGlvbiB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIC8vIDEuIEVhcnRoIFNwaGVyZVxuICAgIGNvbnN0IHNwaGVyZUdlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeShHTE9CRV9SQURJVVMsIDcyLCA0OCk7XG4gICAgc3BoZXJlR2VvLmNvbXB1dGVCb3VuZHNUcmVlKCk7XG4gICAgdGhpcy5lYXJ0aE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICByb3VnaG5lc3M6IDAuNjUsXG4gICAgICBtZXRhbG5lc3M6IDAuMDgsXG4gICAgfSk7XG4gICAgdGhpcy5nbG9iZU1lc2ggPSBuZXcgVEhSRUUuTWVzaChzcGhlcmVHZW8sIHRoaXMuZWFydGhNYXQpO1xuICAgIHRoaXMuZ2xvYmVNZXNoLm5hbWUgPSAnRWFydGhHbG9iZSc7XG4gICAgdGhpcy5yb290LmFkZCh0aGlzLmdsb2JlTWVzaCk7XG5cbiAgICAvLyAyLiBBdG1vc3BoZXJpYyBGcmVzbmVsIFJpbSBHbG93XG4gICAgY29uc3QgYXRtb0dlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeShHTE9CRV9SQURJVVMgKiAxLjA0NSwgNDgsIDMyKTtcbiAgICBjb25zdCBhdG1vTWF0ID0gbmV3IFRIUkVFLlNoYWRlck1hdGVyaWFsKHtcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgIHNpZGU6IFRIUkVFLkJhY2tTaWRlLFxuICAgICAgdW5pZm9ybXM6IHtcbiAgICAgICAgdUNvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoMHgyOGQ2ZjUpIH0sXG4gICAgICB9LFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMyB2Tm9ybWFsO1xuICAgICAgICB2YXJ5aW5nIHZlYzMgdlZpZXdEaXI7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2ZWM0IG12UG9zID0gbW9kZWxWaWV3TWF0cml4ICogdmVjNChwb3NpdGlvbiwgMS4wKTtcbiAgICAgICAgICB2Tm9ybWFsID0gbm9ybWFsaXplKG5vcm1hbE1hdHJpeCAqIG5vcm1hbCk7XG4gICAgICAgICAgdlZpZXdEaXIgPSBub3JtYWxpemUoLW12UG9zLnh5eik7XG4gICAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogbXZQb3M7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIHZlYzMgdUNvbG9yO1xuICAgICAgICB2YXJ5aW5nIHZlYzMgdk5vcm1hbDtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZWaWV3RGlyO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgZmxvYXQgcmltID0gMS4wIC0gbWF4KDAuMCwgZG90KC12Tm9ybWFsLCB2Vmlld0RpcikpO1xuICAgICAgICAgIGZsb2F0IGdsb3cgPSBwb3cocmltLCAzLjIpICogMC43MjtcbiAgICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KHVDb2xvciwgZ2xvdyk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgfSk7XG4gICAgY29uc3QgYXRtb01lc2ggPSBuZXcgVEhSRUUuTWVzaChhdG1vR2VvLCBhdG1vTWF0KTtcbiAgICB0aGlzLnJvb3QuYWRkKGF0bW9NZXNoKTtcblxuICAgIC8vIDMuIFN0YXJmaWVsZCAmIFJhZGFyIENvbXBhc3MgQmV6ZWxcbiAgICB0aGlzLmJ1aWxkQmFja2Ryb3AoKTtcblxuICAgIC8vIDQuIEdyYXRpY3VsZXMgKDE1XHUwMEIwIGdyaWQgKyBFcXVhdG9yICsgUHJpbWUgTWVyaWRpYW4gKyBEZWdyZWUgTGFiZWxzKVxuICAgIGNvbnN0IHsgZXF1YXRvciwgcHJpbWUgfSA9IHRoaXMuYnVpbGRHcmF0aWN1bGVzKCk7XG4gICAgdGhpcy5lcXVhdG9yTWVzaCA9IGVxdWF0b3I7XG4gICAgdGhpcy5wcmltZU1lcmlkaWFuTWVzaCA9IHByaW1lO1xuXG4gICAgLy8gNS4gRHluYW1pYyBBY3RpdmUgQWltIExhdGl0dWRlIFJpbmcgJiBMb25naXR1ZGUgQXJjXG4gICAgY29uc3QgYWN0aXZlTGF0R2VvID0gbmV3IFRIUkVFLlRvcnVzR2VvbWV0cnkoR0xPQkVfUkFESVVTICsgMC4wMzIsIDAuMDE2LCA4LCA5Nik7XG4gICAgYWN0aXZlTGF0R2VvLnJvdGF0ZVgoTWF0aC5QSSAvIDIpO1xuICAgIGNvbnN0IGFjdGl2ZUxhdE1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHgzOGUyZjUsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuODUsXG4gICAgfSk7XG4gICAgdGhpcy5hY3RpdmVMYXRSaW5nID0gbmV3IFRIUkVFLk1lc2goYWN0aXZlTGF0R2VvLCBhY3RpdmVMYXRNYXQpO1xuICAgIHRoaXMuYWN0aXZlTGF0UmluZy52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5yb290LmFkZCh0aGlzLmFjdGl2ZUxhdFJpbmcpO1xuXG4gICAgLy8gU2VtaWNpcmNsZSBtZXJpZGlhbiBhcmMgZnJvbSBTb3V0aCBQb2xlIHRvIE5vcnRoIFBvbGUgYWxvbmcgK1ggKGxvbiA9IDApXG4gICAgY29uc3QgbWVyUHRzOiBUSFJFRS5WZWN0b3IzW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSA0ODsgaSsrKSB7XG4gICAgICBjb25zdCBsYXQgPSAtOTAgKyAoaSAvIDQ4KSAqIDE4MDtcbiAgICAgIG1lclB0cy5wdXNoKGxhdExvblRvVmVjMyhsYXQsIDAsIEdMT0JFX1JBRElVUyArIDAuMDMyKSk7XG4gICAgfVxuICAgIGNvbnN0IG1lckN1cnZlID0gbmV3IFRIUkVFLkNhdG11bGxSb21DdXJ2ZTMobWVyUHRzKTtcbiAgICBjb25zdCBhY3RpdmVMb25HZW8gPSBuZXcgVEhSRUUuVHViZUdlb21ldHJ5KG1lckN1cnZlLCA0OCwgMC4wMTYsIDYsIGZhbHNlKTtcbiAgICBjb25zdCBhY3RpdmVMb25NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4MzhlMmY1LFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjg1LFxuICAgIH0pO1xuICAgIHRoaXMuYWN0aXZlTG9uQXJjID0gbmV3IFRIUkVFLk1lc2goYWN0aXZlTG9uR2VvLCBhY3RpdmVMb25NYXQpO1xuICAgIHRoaXMuYWN0aXZlTG9uQXJjLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnJvb3QuYWRkKHRoaXMuYWN0aXZlTG9uQXJjKTtcblxuICAgIC8vIDYuIEhvdmVyIFJldGljbGVcbiAgICBjb25zdCByZXRPdXRlciA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjE2LCAwLjIxLCAyOCksXG4gICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHgzOGUyZjUsXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjksXG4gICAgICB9KVxuICAgICk7XG4gICAgY29uc3QgcmV0SW5uZXIgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMC4wMywgMC4wNiwgMTYpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6IDB4ZmZmZmZmLFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC45NSxcbiAgICAgIH0pXG4gICAgKTtcbiAgICB0aGlzLnJldGljbGVHcm91cC5hZGQocmV0T3V0ZXIsIHJldElubmVyKTtcbiAgICB0aGlzLnJldGljbGVHcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5yb290LmFkZCh0aGlzLnJldGljbGVHcm91cCk7XG5cbiAgICAvLyA3LiBUYXJnZXQgUGluIEdyb3VwIChwb3B1bGF0ZWQgYnkgR0xCKVxuICAgIHRoaXMucGluR3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMucm9vdC5hZGQodGhpcy5waW5Hcm91cCk7XG5cbiAgICAvLyA4LiBSZXNjdWUgQWlyY3JhZnQgR3JvdXAgKHBvcHVsYXRlZCBieSBHTEIpXG4gICAgdGhpcy5yb290LmFkZCh0aGlzLnBsYW5lR3JvdXApO1xuXG4gICAgLy8gOS4gRmxpZ2h0IEFyYywgUmFkYXIgUGluZyAmIFdyb25nLU9jZWFuIEZsYXJlXG4gICAgdGhpcy5yb290LmFkZCh0aGlzLmZsaWdodEFyY0dyb3VwKTtcblxuICAgIGNvbnN0IHBpbmdHZW8gPSBuZXcgVEhSRUUuUmluZ0dlb21ldHJ5KDAuMTgsIDAuMjcsIDM2KTtcbiAgICBjb25zdCBwaW5nTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDI2ZTY4YSxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLnBpbmdSaW5nID0gbmV3IFRIUkVFLk1lc2gocGluZ0dlbywgcGluZ01hdCk7XG4gICAgdGhpcy5waW5nR3JvdXAuYWRkKHRoaXMucGluZ1JpbmcpO1xuICAgIHRoaXMucGluZ0dyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnJvb3QuYWRkKHRoaXMucGluZ0dyb3VwKTtcblxuICAgIHRoaXMuYnVpbGRXcm9uZ0ZsYXJlKCk7XG4gICAgdGhpcy5yb290LmFkZCh0aGlzLndyb25nRmxhcmVHcm91cCk7XG5cbiAgICAvLyAxMC4gRW52aXJvbm1lbnRhbCBDaGFsbGVuZ2VzIEdyb3Vwc1xuICAgIHRoaXMucm9vdC5hZGQodGhpcy5mb2dHcm91cCk7XG4gICAgdGhpcy5yb290LmFkZCh0aGlzLmN1cnJlbnRHcm91cCk7XG4gIH1cblxuICBhc3luYyBsb2FkQXNzZXRzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG4gICAgY29uc3QgZ2x0ZkxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG5cbiAgICBjb25zdCBbYWxiZWRvLCByb3VnaG5lc3MsIHBsYW5lR2x0ZiwgaHViR2x0ZiwgcGluR2x0Zl0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICB0ZXhMb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvdGV4dHVyZXMvZWFydGhfYWxiZWRvLnBuZycpLFxuICAgICAgdGV4TG9hZGVyLmxvYWRBc3luYygnYXNzZXRzL3RleHR1cmVzL2VhcnRoX3JvdWdobmVzcy5wbmcnKSxcbiAgICAgIGdsdGZMb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvbW9kZWxzL3Jlc2N1ZV9wbGFuZS5nbGInKSxcbiAgICAgIGdsdGZMb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvbW9kZWxzL3Jlc2N1ZV9odWIuZ2xiJyksXG4gICAgICBnbHRmTG9hZGVyLmxvYWRBc3luYygnYXNzZXRzL21vZGVscy9kaXN0cmVzc19waW4uZ2xiJyksXG4gICAgXSk7XG5cbiAgICBhbGJlZG8uY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIGFsYmVkby5hbmlzb3Ryb3B5ID0gODtcbiAgICByb3VnaG5lc3MuYW5pc290cm9weSA9IDQ7XG4gICAgdGhpcy5lYXJ0aE1hdC5tYXAgPSBhbGJlZG87XG4gICAgdGhpcy5lYXJ0aE1hdC5yb3VnaG5lc3NNYXAgPSByb3VnaG5lc3M7XG4gICAgdGhpcy5lYXJ0aE1hdC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgdGhpcy50ZXh0dXJlc1RvV2FybXVwLnB1c2goYWxiZWRvLCByb3VnaG5lc3MpO1xuXG4gICAgLy8gU2V0dXAgUmVzY3VlIFBsYW5lIChyb3RhdGUgWSBieSBQSSBzbyBub3NlIGZhY2VzICtaIGZvciBUaHJlZS5qcyBsb29rQXQpXG4gICAgY29uc3QgcGxhbmVNb2RlbCA9IHBsYW5lR2x0Zi5zY2VuZTtcbiAgICBwbGFuZU1vZGVsLnNjYWxlLnNldFNjYWxhcigwLjI2KTtcbiAgICBwbGFuZU1vZGVsLnJvdGF0aW9uLnkgPSBNYXRoLlBJO1xuICAgIHRoaXMucGxhbmVQcm9wcyA9IFtdO1xuICAgIHBsYW5lTW9kZWwudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgaWYgKG9iai5uYW1lID09PSAnUHJvcEwnIHx8IG9iai5uYW1lID09PSAnUHJvcFInKSB7XG4gICAgICAgIHRoaXMucGxhbmVQcm9wcy5wdXNoKG9iaik7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5wbGFuZUdyb3VwLmFkZChwbGFuZU1vZGVsKTtcblxuICAgIC8vIFNldHVwIFRhcmdldCBQaW5cbiAgICBjb25zdCBwaW5Nb2RlbCA9IHBpbkdsdGYuc2NlbmU7XG4gICAgcGluTW9kZWwuc2NhbGUuc2V0U2NhbGFyKDAuNDIpO1xuICAgIC8vIEFsaWduIHBpbiBZLXVwIHRvIHN1cmZhY2Ugbm9ybWFsIFotZm9yd2FyZCB2aWEgd3JhcHBlclxuICAgIHBpbk1vZGVsLnJvdGF0aW9uLnggPSBNYXRoLlBJIC8gMjtcbiAgICB0aGlzLnBpbkdyb3VwLmFkZChwaW5Nb2RlbCk7XG5cbiAgICAvLyBTZXR1cCA2IEdsb2JhbCBSZXNjdWUgSHVic1xuICAgIGNvbnN0IGh1YlRlbXBsYXRlID0gaHViR2x0Zi5zY2VuZTtcbiAgICBmb3IgKGNvbnN0IGh1YiBvZiBSRVNDVUVfSFVCUykge1xuICAgICAgY29uc3QgaHViQ2xvbmUgPSBodWJUZW1wbGF0ZS5jbG9uZSh0cnVlKTtcbiAgICAgIGh1YkNsb25lLnNjYWxlLnNldFNjYWxhcigwLjI0KTtcbiAgICAgIGh1YkNsb25lLnJvdGF0aW9uLnggPSBNYXRoLlBJIC8gMjtcblxuICAgICAgY29uc3Qgd3JhcHBlciA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgICAgY29uc3QgcG9zID0gbGF0TG9uVG9WZWMzKGh1Yi5sYXQsIGh1Yi5sb24sIEdMT0JFX1JBRElVUyArIDAuMDA1KTtcbiAgICAgIHdyYXBwZXIucG9zaXRpb24uY29weShwb3MpO1xuICAgICAgd3JhcHBlci5sb29rQXQocG9zLmNsb25lKCkubXVsdGlwbHlTY2FsYXIoMikpO1xuICAgICAgd3JhcHBlci5hZGQoaHViQ2xvbmUpO1xuICAgICAgdGhpcy5yb290LmFkZCh3cmFwcGVyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQmFja2Ryb3AoKTogdm9pZCB7XG4gICAgLy8gU3VidGxlIGRlZXAtc3BhY2Ugc3RhcmZpZWxkXG4gICAgY29uc3Qgc3RhckNvdW50ID0gNDIwO1xuICAgIGNvbnN0IHBvc2l0aW9ucyA9IG5ldyBGbG9hdDMyQXJyYXkoc3RhckNvdW50ICogMyk7XG4gICAgbGV0IHNlZWQgPSAxMzM3O1xuICAgIGNvbnN0IHJhbmQgPSAoKSA9PiB7XG4gICAgICBzZWVkID0gKHNlZWQgKiAxNjgwNykgJSAyMTQ3NDgzNjQ3O1xuICAgICAgcmV0dXJuIChzZWVkIC0gMSkgLyAyMTQ3NDgzNjQ2O1xuICAgIH07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGFyQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdSA9IHJhbmQoKTtcbiAgICAgIGNvbnN0IHYgPSByYW5kKCk7XG4gICAgICBjb25zdCB0aGV0YSA9IHUgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHBoaSA9IE1hdGguYWNvcygyICogdiAtIDEpO1xuICAgICAgY29uc3QgciA9IDM0ICsgcmFuZCgpICogMjQ7XG4gICAgICBwb3NpdGlvbnNbaSAqIDNdID0gciAqIE1hdGguc2luKHBoaSkgKiBNYXRoLmNvcyh0aGV0YSk7XG4gICAgICBwb3NpdGlvbnNbaSAqIDMgKyAxXSA9IHIgKiBNYXRoLmNvcyhwaGkpO1xuICAgICAgcG9zaXRpb25zW2kgKiAzICsgMl0gPSByICogTWF0aC5zaW4ocGhpKSAqIE1hdGguc2luKHRoZXRhKTtcbiAgICB9XG4gICAgY29uc3Qgc3RhckdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIHN0YXJHZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUocG9zaXRpb25zLCAzKSk7XG4gICAgY29uc3Qgc3Rhck1hdCA9IG5ldyBUSFJFRS5Qb2ludHNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHg5OWQ2ZjIsXG4gICAgICBzaXplOiAwLjE0LFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjU1LFxuICAgICAgc2l6ZUF0dGVudWF0aW9uOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMucm9vdC5hZGQobmV3IFRIUkVFLlBvaW50cyhzdGFyR2VvLCBzdGFyTWF0KSk7XG5cbiAgICAvLyBGYWludCBob2xvZ3JhcGhpYyBhdmlhdGlvbiBiZXplbCByaW5ncyBhcm91bmQgdGhlIGdsb2JlXG4gICAgY29uc3QgYmV6ZWwxID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuVG9ydXNHZW9tZXRyeShHTE9CRV9SQURJVVMgKiAxLjI0LCAwLjAxMiwgOCwgOTYpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6IDB4MjY4OGE4LFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC4yNSxcbiAgICAgIH0pXG4gICAgKTtcbiAgICBiZXplbDEucm90YXRpb24ueCA9IE1hdGguUEkgLyAyO1xuICAgIGNvbnN0IGJlemVsMiA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLlRvcnVzR2VvbWV0cnkoR0xPQkVfUkFESVVTICogMS4zMiwgMC4wMDgsIDgsIDk2KSxcbiAgICAgIG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweDFkNmE4OCxcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAuMTgsXG4gICAgICB9KVxuICAgICk7XG4gICAgYmV6ZWwyLnJvdGF0aW9uLnggPSBNYXRoLlBJIC8gMiArIDAuMjg7XG4gICAgYmV6ZWwyLnJvdGF0aW9uLnogPSAwLjIyO1xuICAgIHRoaXMuYmV6ZWxHcm91cC5hZGQoYmV6ZWwxLCBiZXplbDIpO1xuICAgIHRoaXMucm9vdC5hZGQodGhpcy5iZXplbEdyb3VwKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRHcmF0aWN1bGVzKCk6IHsgZXF1YXRvcjogVEhSRUUuTWVzaDsgcHJpbWU6IFRIUkVFLk1lc2ggfSB7XG4gICAgY29uc3QgciA9IEdMT0JFX1JBRElVUyArIDAuMDE0O1xuICAgIGNvbnN0IGdyaWRQb3NpdGlvbnM6IG51bWJlcltdID0gW107XG5cbiAgICAvLyBMYXRpdHVkZSBwYXJhbGxlbHMgZXZlcnkgMTUgZGVnICgtNzUgdG8gKzc1LCBza2lwcGluZyAwIHdoaWNoIGlzIEVxdWF0b3IpXG4gICAgZm9yIChsZXQgbGF0ID0gLTc1OyBsYXQgPD0gNzU7IGxhdCArPSAxNSkge1xuICAgICAgaWYgKGxhdCA9PT0gMCkgY29udGludWU7XG4gICAgICBjb25zdCBzZWdzID0gOTY7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ3M7IGkrKykge1xuICAgICAgICBjb25zdCBsb24wID0gLTE4MCArIChpIC8gc2VncykgKiAzNjA7XG4gICAgICAgIGNvbnN0IGxvbjEgPSAtMTgwICsgKChpICsgMSkgLyBzZWdzKSAqIDM2MDtcbiAgICAgICAgY29uc3QgcDAgPSBsYXRMb25Ub1ZlYzMobGF0LCBsb24wLCByKTtcbiAgICAgICAgY29uc3QgcDEgPSBsYXRMb25Ub1ZlYzMobGF0LCBsb24xLCByKTtcbiAgICAgICAgZ3JpZFBvc2l0aW9ucy5wdXNoKHAwLngsIHAwLnksIHAwLnosIHAxLngsIHAxLnksIHAxLnopO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIExvbmdpdHVkZSBtZXJpZGlhbnMgZXZlcnkgMTUgZGVnICgtMTY1IHRvICsxODAsIHNraXBwaW5nIDAgd2hpY2ggaXMgUHJpbWUgTWVyaWRpYW4pXG4gICAgZm9yIChsZXQgbG9uID0gLTE2NTsgbG9uIDw9IDE4MDsgbG9uICs9IDE1KSB7XG4gICAgICBpZiAobG9uID09PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHNlZ3MgPSA2NDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VnczsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGxhdDAgPSAtODUgKyAoaSAvIHNlZ3MpICogMTcwO1xuICAgICAgICBjb25zdCBsYXQxID0gLTg1ICsgKChpICsgMSkgLyBzZWdzKSAqIDE3MDtcbiAgICAgICAgY29uc3QgcDAgPSBsYXRMb25Ub1ZlYzMobGF0MCwgbG9uLCByKTtcbiAgICAgICAgY29uc3QgcDEgPSBsYXRMb25Ub1ZlYzMobGF0MSwgbG9uLCByKTtcbiAgICAgICAgZ3JpZFBvc2l0aW9ucy5wdXNoKHAwLngsIHAwLnksIHAwLnosIHAxLngsIHAxLnksIHAxLnopO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGdyaWRHZW8gPSBuZXcgVEhSRUUuQnVmZmVyR2VvbWV0cnkoKTtcbiAgICBncmlkR2VvLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZShncmlkUG9zaXRpb25zLCAzKSk7XG4gICAgY29uc3QgZ3JpZE1hdCA9IG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHgzYWQ1ZWIsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMzQsXG4gICAgfSk7XG4gICAgdGhpcy5yb290LmFkZChuZXcgVEhSRUUuTGluZVNlZ21lbnRzKGdyaWRHZW8sIGdyaWRNYXQpKTtcblxuICAgIC8vIEdsb3dpbmcgR29sZCBFcXVhdG9yICgwXHUwMEIwIExhdGl0dWRlKVxuICAgIGNvbnN0IGVxR2VvID0gbmV3IFRIUkVFLlRvcnVzR2VvbWV0cnkoR0xPQkVfUkFESVVTICsgMC4wMjQsIDAuMDIyLCA4LCAxMjgpO1xuICAgIGVxR2VvLnJvdGF0ZVgoTWF0aC5QSSAvIDIpO1xuICAgIGNvbnN0IGVxTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmYjgzMCxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC45MixcbiAgICB9KTtcbiAgICBjb25zdCBlcXVhdG9yID0gbmV3IFRIUkVFLk1lc2goZXFHZW8sIGVxTWF0KTtcbiAgICB0aGlzLnJvb3QuYWRkKGVxdWF0b3IpO1xuXG4gICAgLy8gR2xvd2luZyBSb3NlIFByaW1lIE1lcmlkaWFuICgwXHUwMEIwIExvbmdpdHVkZSwgU291dGggUG9sZSB0byBOb3J0aCBQb2xlKVxuICAgIGNvbnN0IHBtUHRzOiBUSFJFRS5WZWN0b3IzW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSA2NDsgaSsrKSB7XG4gICAgICBjb25zdCBsYXQgPSAtOTAgKyAoaSAvIDY0KSAqIDE4MDtcbiAgICAgIHBtUHRzLnB1c2gobGF0TG9uVG9WZWMzKGxhdCwgMCwgR0xPQkVfUkFESVVTICsgMC4wMjQpKTtcbiAgICB9XG4gICAgY29uc3QgcG1HZW8gPSBuZXcgVEhSRUUuVHViZUdlb21ldHJ5KG5ldyBUSFJFRS5DYXRtdWxsUm9tQ3VydmUzKHBtUHRzKSwgNjQsIDAuMDIyLCA2LCBmYWxzZSk7XG4gICAgY29uc3QgcG1NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmY1YTdlLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjkyLFxuICAgIH0pO1xuICAgIGNvbnN0IHByaW1lID0gbmV3IFRIUkVFLk1lc2gocG1HZW8sIHBtTWF0KTtcbiAgICB0aGlzLnJvb3QuYWRkKHByaW1lKTtcblxuICAgIC8vIENyaXNwIDNEIERlZ3JlZSBMYWJlbHMgYWxvbmcgRXF1YXRvciAmIDQgTWFqb3IgTWVyaWRpYW5zXG4gICAgY29uc3QgbGFiZWxSID0gR0xPQkVfUkFESVVTICsgMC4wOTU7XG4gICAgZm9yIChsZXQgbG9uID0gLTE1MDsgbG9uIDw9IDE4MDsgbG9uICs9IDMwKSB7XG4gICAgICBpZiAobG9uID09PSAwKSB7XG4gICAgICAgIHRoaXMuYWRkRGVncmVlU3ByaXRlKCcwXHUwMEIwIEVRJywgMi41LCAwLCBsYWJlbFIgKyAwLjA0LCAnI2ZmZGE2NicsICdyZ2JhKDgsMTgsMzIsMC44OCknKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHR4dCA9IGxvbiA9PT0gMTgwID8gJzE4MFx1MDBCMCcgOiBsb24gPiAwID8gYCR7bG9ufVx1MDBCMEVgIDogYCR7TWF0aC5hYnMobG9uKX1cdTAwQjBXYDtcbiAgICAgICAgdGhpcy5hZGREZWdyZWVTcHJpdGUodHh0LCAwLCBsb24sIGxhYmVsUiwgJyNmZmNiNmInLCAncmdiYSg2LDE2LDMwLDAuNzgpJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgbGF0TGFiZWxNZXJzID0gWzAsIDkwLCAtOTAsIDE4MF07XG4gICAgZm9yIChjb25zdCBsb24gb2YgbGF0TGFiZWxNZXJzKSB7XG4gICAgICBmb3IgKGNvbnN0IGxhdCBvZiBbLTYwLCAtMzAsIDMwLCA2MF0pIHtcbiAgICAgICAgY29uc3QgdHh0ID0gbGF0ID4gMCA/IGAke2xhdH1cdTAwQjBOYCA6IGAke01hdGguYWJzKGxhdCl9XHUwMEIwU2A7XG4gICAgICAgIGNvbnN0IGNvbCA9IGxvbiA9PT0gMCA/ICcjZmY5NGFjJyA6ICcjN2FlOWY3JztcbiAgICAgICAgdGhpcy5hZGREZWdyZWVTcHJpdGUodHh0LCBsYXQsIGxvbiwgbGFiZWxSLCBjb2wsICdyZ2JhKDYsMTYsMzAsMC43NSknKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4geyBlcXVhdG9yLCBwcmltZSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBhZGREZWdyZWVTcHJpdGUoXG4gICAgdGV4dDogc3RyaW5nLFxuICAgIGxhdDogbnVtYmVyLFxuICAgIGxvbjogbnVtYmVyLFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgYmdDb2xvcjogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgIGNhbnZhcy53aWR0aCA9IDE5MjtcbiAgICBjYW52YXMuaGVpZ2h0ID0gNTY7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgY2FudmFzLndpZHRoLCBjYW52YXMuaGVpZ2h0KTtcblxuICAgIC8vIFJvdW5kZWQgcGlsbCBiYWNraW5nXG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnQ29sb3I7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjb25zdCBwYWQgPSA2O1xuICAgIGNvbnN0IHcgPSBjYW52YXMud2lkdGggLSBwYWQgKiAyO1xuICAgIGNvbnN0IGggPSBjYW52YXMuaGVpZ2h0IC0gcGFkICogMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChwYWQsIHBhZCwgdywgaCwgMTApO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDI0cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHRleHQsIGNhbnZhcy53aWR0aCAvIDIsIGNhbnZhcy5oZWlnaHQgLyAyICsgMSk7XG5cbiAgICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZShjYW52YXMpO1xuICAgIHRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLlNwcml0ZU1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGV4LFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBkZXB0aFRlc3Q6IHRydWUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICBjb25zdCBzcHJpdGUgPSBuZXcgVEhSRUUuU3ByaXRlKG1hdCk7XG4gICAgc3ByaXRlLnBvc2l0aW9uLmNvcHkobGF0TG9uVG9WZWMzKGxhdCwgbG9uLCByYWRpdXMpKTtcbiAgICBzcHJpdGUuc2NhbGUuc2V0KDAuNzIsIDAuMjIsIDEpO1xuICAgIHRoaXMucm9vdC5hZGQoc3ByaXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRXcm9uZ0ZsYXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IGJhckdlbyA9IG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgwLjQ0LCAwLjA3NSwgMC4wNCk7XG4gICAgY29uc3QgYmFyTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmNDc1NyxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC45NSxcbiAgICB9KTtcbiAgICBjb25zdCBiMSA9IG5ldyBUSFJFRS5NZXNoKGJhckdlbywgYmFyTWF0KTtcbiAgICBiMS5yb3RhdGlvbi56ID0gTWF0aC5QSSAvIDQ7XG4gICAgY29uc3QgYjIgPSBuZXcgVEhSRUUuTWVzaChiYXJHZW8sIGJhck1hdCk7XG4gICAgYjIucm90YXRpb24ueiA9IC1NYXRoLlBJIC8gNDtcbiAgICB0aGlzLndyb25nRmxhcmVHcm91cC5hZGQoYjEsIGIyKTtcbiAgICB0aGlzLndyb25nRmxhcmVHcm91cC52aXNpYmxlID0gZmFsc2U7XG4gIH1cblxuICBzZXRBaW1IaWdobGlnaHQoY29vcmQ6IExhdExvbiB8IG51bGwsIGlzUGlubmVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCFjb29yZCkge1xuICAgICAgdGhpcy5hY3RpdmVMYXRSaW5nLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMuYWN0aXZlTG9uQXJjLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMucmV0aWNsZUdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBsYXRSYWQgPSBjb29yZC5sYXQgKiBERUcyUkFEO1xuICAgIGNvbnN0IHJMYXQgPSBNYXRoLm1heCgwLjA1LCBNYXRoLmNvcyhsYXRSYWQpKTtcbiAgICB0aGlzLmFjdGl2ZUxhdFJpbmcudmlzaWJsZSA9IHRydWU7XG4gICAgdGhpcy5hY3RpdmVMYXRSaW5nLnBvc2l0aW9uLnkgPSBNYXRoLnNpbihsYXRSYWQpICogKEdMT0JFX1JBRElVUyArIDAuMDMyKTtcbiAgICB0aGlzLmFjdGl2ZUxhdFJpbmcuc2NhbGUuc2V0KHJMYXQsIDEsIHJMYXQpO1xuXG4gICAgdGhpcy5hY3RpdmVMb25BcmMudmlzaWJsZSA9IHRydWU7XG4gICAgdGhpcy5hY3RpdmVMb25BcmMucm90YXRpb24ueSA9IGNvb3JkLmxvbiAqIERFRzJSQUQ7XG5cbiAgICBjb25zdCBjb2wgPSBpc1Bpbm5lZCA/IDB4ZmZjNDNkIDogMHgzOGUyZjU7XG4gICAgKHRoaXMuYWN0aXZlTGF0UmluZy5tYXRlcmlhbCBhcyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCkuY29sb3Iuc2V0SGV4KGNvbCk7XG4gICAgKHRoaXMuYWN0aXZlTG9uQXJjLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKS5jb2xvci5zZXRIZXgoY29sKTtcblxuICAgIC8vIFN1cmZhY2UgcmV0aWNsZVxuICAgIGNvbnN0IHBvcyA9IGxhdExvblRvVmVjMyhjb29yZC5sYXQsIGNvb3JkLmxvbiwgR0xPQkVfUkFESVVTICsgMC4wMyk7XG4gICAgdGhpcy5yZXRpY2xlR3JvdXAudmlzaWJsZSA9IHRydWU7XG4gICAgdGhpcy5yZXRpY2xlR3JvdXAucG9zaXRpb24uY29weShwb3MpO1xuICAgIHRoaXMucmV0aWNsZUdyb3VwLmxvb2tBdChwb3MuY2xvbmUoKS5tdWx0aXBseVNjYWxhcigyKSk7XG4gIH1cblxuICBzZXRQaW4oY29vcmQ6IExhdExvbiB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIWNvb3JkKSB7XG4gICAgICB0aGlzLnBpbkdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcG9zID0gbGF0TG9uVG9WZWMzKGNvb3JkLmxhdCwgY29vcmQubG9uLCBHTE9CRV9SQURJVVMgKyAwLjAxKTtcbiAgICB0aGlzLnBpbkdyb3VwLnZpc2libGUgPSB0cnVlO1xuICAgIHRoaXMucGluR3JvdXAucG9zaXRpb24uY29weShwb3MpO1xuICAgIHRoaXMucGluR3JvdXAubG9va0F0KHBvcy5jbG9uZSgpLm11bHRpcGx5U2NhbGFyKDIpKTtcbiAgfVxuXG4gIHNldHVwRW52aXJvbm1lbnRGb3JNaXNzaW9uKG1pc3Npb246IE1pc3Npb24pOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyRW52aXJvbm1lbnQoKTtcblxuICAgIC8vIERlbnNlIEZvZyBQYXRjaGVzIG9ic2N1cmluZyB0aGUgdGFyZ2V0IGhlbWlzcGhlcmUgcmVnaW9uIHVudGlsIHNjYW5uZWRcbiAgICBpZiAobWlzc2lvbi5oYXNGb2cpIHtcbiAgICAgIGNvbnN0IGZvZ1RleCA9IHRoaXMuY3JlYXRlRm9nVGV4dHVyZSgpO1xuICAgICAgY29uc3Qgb2Zmc2V0czogQXJyYXk8W251bWJlciwgbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgICAgICAgWzAsIDAsIDIuM10sXG4gICAgICAgIFs3LCA5LCAxLjldLFxuICAgICAgICBbLTgsIDcsIDEuODVdLFxuICAgICAgICBbNiwgLTEwLCAyLjBdLFxuICAgICAgICBbLTcsIC04LCAxLjk1XSxcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IFtkTGF0LCBkTG9uLCBzY2FsZV0gb2Ygb2Zmc2V0cykge1xuICAgICAgICBjb25zdCBsYXQgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAobWlzc2lvbi5sYXQgKyBkTGF0LCAtODAsIDgwKTtcbiAgICAgICAgbGV0IGxvbiA9IG1pc3Npb24ubG9uICsgZExvbjtcbiAgICAgICAgaWYgKGxvbiA+IDE4MCkgbG9uIC09IDM2MDtcbiAgICAgICAgaWYgKGxvbiA8IC0xODApIGxvbiArPSAzNjA7XG5cbiAgICAgICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLlNwcml0ZU1hdGVyaWFsKHtcbiAgICAgICAgICBtYXA6IGZvZ1RleCxcbiAgICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgICBvcGFjaXR5OiAwLjc4LFxuICAgICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgICAgIGNvbG9yOiAweGQwZThmNSxcbiAgICAgICAgfSk7XG4gICAgICAgIGNvbnN0IHNwcml0ZSA9IG5ldyBUSFJFRS5TcHJpdGUobWF0KTtcbiAgICAgICAgc3ByaXRlLnBvc2l0aW9uLmNvcHkobGF0TG9uVG9WZWMzKGxhdCwgbG9uLCBHTE9CRV9SQURJVVMgKyAwLjE2KSk7XG4gICAgICAgIHNwcml0ZS5zY2FsZS5zZXQoc2NhbGUsIHNjYWxlLCAxKTtcbiAgICAgICAgdGhpcy5mb2dHcm91cC5hZGQoc3ByaXRlKTtcbiAgICAgICAgdGhpcy5mb2dQYXRjaGVzLnB1c2goe1xuICAgICAgICAgIHNwcml0ZSxcbiAgICAgICAgICBsYXQsXG4gICAgICAgICAgbG9uLFxuICAgICAgICAgIGJhc2VPcGFjaXR5OiAwLjc4LFxuICAgICAgICAgIGN1cnJlbnRPcGFjaXR5OiAwLjc4LFxuICAgICAgICAgIHNjYW5uZWRUaW1lcjogMCxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU2hpZnRpbmcgT2NlYW4gQ3VycmVudCB2aXN1YWwgZmxvdyBhcmNzXG4gICAgaWYgKG1pc3Npb24uaGFzQ3VycmVudCkge1xuICAgICAgdGhpcy5yZWJ1aWxkQ3VycmVudFZpc3VhbHMobWlzc2lvbik7XG4gICAgfVxuICB9XG5cbiAgcmVidWlsZEN1cnJlbnRWaXN1YWxzKG1pc3Npb246IE1pc3Npb24pOiB2b2lkIHtcbiAgICB3aGlsZSAodGhpcy5jdXJyZW50R3JvdXAuY2hpbGRyZW4ubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgY2hpbGQgPSB0aGlzLmN1cnJlbnRHcm91cC5jaGlsZHJlbi5wb3AoKSE7XG4gICAgICBpZiAoY2hpbGQgaW5zdGFuY2VvZiBUSFJFRS5NZXNoKSB7XG4gICAgICAgIGNoaWxkLmdlb21ldHJ5LmRpc3Bvc2UoKTtcbiAgICAgICAgKGNoaWxkLm1hdGVyaWFsIGFzIFRIUkVFLk1hdGVyaWFsKS5kaXNwb3NlKCk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICghbWlzc2lvbi5oYXNDdXJyZW50KSByZXR1cm47XG5cbiAgICBjb25zdCBkaXJMYXQgPSBNYXRoLnNpZ24obWlzc2lvbi5kcmlmdExhdFBlclNlYyB8fCAxKTtcbiAgICBjb25zdCBkaXJMb24gPSBNYXRoLnNpZ24obWlzc2lvbi5kcmlmdExvblBlclNlYyB8fCAxKTtcblxuICAgIGZvciAobGV0IGkgPSAtMTsgaSA8PSAxOyBpKyspIHtcbiAgICAgIGNvbnN0IHN0YXJ0TGF0ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKG1pc3Npb24ubGF0ICsgaSAqIDMuNSAtIGRpckxhdCAqIDUsIC04MCwgODApO1xuICAgICAgY29uc3Qgc3RhcnRMb24gPSBtaXNzaW9uLmxvbiAtIGkgKiAzLjAgLSBkaXJMb24gKiA2O1xuICAgICAgY29uc3QgZW5kTGF0ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHN0YXJ0TGF0ICsgZGlyTGF0ICogMTAsIC04MCwgODApO1xuICAgICAgY29uc3QgZW5kTG9uID0gc3RhcnRMb24gKyBkaXJMb24gKiAxMjtcblxuICAgICAgY29uc3QgcHRzID0gZ3JlYXRDaXJjbGVBcmNQb2ludHMoXG4gICAgICAgIHsgbGF0OiBzdGFydExhdCwgbG9uOiBzdGFydExvbiB9LFxuICAgICAgICB7IGxhdDogZW5kTGF0LCBsb246IGVuZExvbiB9LFxuICAgICAgICAxNixcbiAgICAgICAgR0xPQkVfUkFESVVTICsgMC4wNDUsXG4gICAgICAgIDAuMDRcbiAgICAgICk7XG4gICAgICBjb25zdCBjdXJ2ZSA9IG5ldyBUSFJFRS5DYXRtdWxsUm9tQ3VydmUzKHB0cyk7XG4gICAgICBjb25zdCB0dWJlID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5UdWJlR2VvbWV0cnkoY3VydmUsIDE2LCAwLjAyMiwgNiwgZmFsc2UpLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICAgIGNvbG9yOiAweDM4ZTJmNSxcbiAgICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgICBvcGFjaXR5OiAwLjY1LFxuICAgICAgICB9KVxuICAgICAgKTtcbiAgICAgIHRoaXMuY3VycmVudEdyb3VwLmFkZCh0dWJlKTtcbiAgICB9XG4gIH1cblxuICBjbGVhckVudmlyb25tZW50KCk6IHZvaWQge1xuICAgIHdoaWxlICh0aGlzLmZvZ0dyb3VwLmNoaWxkcmVuLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmZvZ0dyb3VwLmNoaWxkcmVuLnBvcCgpITtcbiAgICAgIGlmIChjIGluc3RhbmNlb2YgVEhSRUUuU3ByaXRlKSB7XG4gICAgICAgIChjLm1hdGVyaWFsIGFzIFRIUkVFLlNwcml0ZU1hdGVyaWFsKS5kaXNwb3NlKCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuZm9nUGF0Y2hlcyA9IFtdO1xuXG4gICAgd2hpbGUgKHRoaXMuY3VycmVudEdyb3VwLmNoaWxkcmVuLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRHcm91cC5jaGlsZHJlbi5wb3AoKSE7XG4gICAgICBpZiAoYyBpbnN0YW5jZW9mIFRIUkVFLk1lc2gpIHtcbiAgICAgICAgYy5nZW9tZXRyeS5kaXNwb3NlKCk7XG4gICAgICAgIChjLm1hdGVyaWFsIGFzIFRIUkVFLk1hdGVyaWFsKS5kaXNwb3NlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgc2NhbkZvZ0F0KGNvb3JkOiBMYXRMb24pOiBib29sZWFuIHtcbiAgICBsZXQgc2Nhbm5lZEFueSA9IGZhbHNlO1xuICAgIGZvciAoY29uc3QgcGF0Y2ggb2YgdGhpcy5mb2dQYXRjaGVzKSB7XG4gICAgICBjb25zdCBkID0gZ3JlYXRDaXJjbGVEaXN0YW5jZURlZyhjb29yZCwgeyBsYXQ6IHBhdGNoLmxhdCwgbG9uOiBwYXRjaC5sb24gfSk7XG4gICAgICBpZiAoZCA8IDE2KSB7XG4gICAgICAgIGlmIChwYXRjaC5zY2FubmVkVGltZXIgPD0gMC4xKSBzY2FubmVkQW55ID0gdHJ1ZTtcbiAgICAgICAgcGF0Y2guc2Nhbm5lZFRpbWVyID0gMy4yO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gc2Nhbm5lZEFueTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlRm9nVGV4dHVyZSgpOiBUSFJFRS5DYW52YXNUZXh0dXJlIHtcbiAgICBjb25zdCBjID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgYy53aWR0aCA9IDEyODtcbiAgICBjLmhlaWdodCA9IDEyODtcbiAgICBjb25zdCBjdHggPSBjLmdldENvbnRleHQoJzJkJykhO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoNjQsIDY0LCA4LCA2NCwgNjQsIDYwKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyMjAsIDI0MCwgMjU1LCAwLjkyKScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICdyZ2JhKDE3NSwgMjEyLCAyMzUsIDAuNTgpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTUwLCAxOTUsIDIyNSwgMC4wKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCAxMjgsIDEyOCk7XG4gICAgY29uc3QgdGV4ID0gbmV3IFRIUkVFLkNhbnZhc1RleHR1cmUoYyk7XG4gICAgdGV4LmNvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgICByZXR1cm4gdGV4O1xuICB9XG5cbiAgbGF1bmNoUmVzY3VlRmxpZ2h0KFxuICAgIGh1YjogUmVzY3VlSHViLFxuICAgIGRlc3RpbmF0aW9uOiBMYXRMb24sXG4gICAgc3VjY2VzczogYm9vbGVhbixcbiAgICBzd2FwcGVkTlM6IGJvb2xlYW4sXG4gICAgc3dhcHBlZEVXOiBib29sZWFuLFxuICAgIG9uQXJyaXZlOiAoKSA9PiB2b2lkLFxuICAgIG9uQ29tcGxldGU6ICgpID0+IHZvaWRcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckZsaWdodEFyYygpO1xuICAgIGNvbnN0IGRpc3QgPSBncmVhdENpcmNsZURpc3RhbmNlRGVnKGh1YiwgZGVzdGluYXRpb24pO1xuICAgIGNvbnN0IGR1cmF0aW9uID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKDAuOTUgKyBkaXN0IC8gOTUsIDEuMCwgMi4wKTtcbiAgICBjb25zdCBwb2ludHMgPSBncmVhdENpcmNsZUFyY1BvaW50cyhodWIsIGRlc3RpbmF0aW9uLCA0OCwgR0xPQkVfUkFESVVTICsgMC4xNCwgMS4wNSk7XG5cbiAgICBjb25zdCBjdXJ2ZSA9IG5ldyBUSFJFRS5DYXRtdWxsUm9tQ3VydmUzKHBvaW50cyk7XG4gICAgY29uc3QgYXJjR2VvID0gbmV3IFRIUkVFLlR1YmVHZW9tZXRyeShjdXJ2ZSwgNDgsIDAuMDI1LCA2LCBmYWxzZSk7XG4gICAgY29uc3QgYXJjTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBzdWNjZXNzID8gMHgyNmU2OGEgOiAweGZmNWE3ZSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC44NSxcbiAgICB9KTtcbiAgICB0aGlzLmZsaWdodEFyY0dyb3VwLmFkZChuZXcgVEhSRUUuTWVzaChhcmNHZW8sIGFyY01hdCkpO1xuXG4gICAgdGhpcy5mbGlnaHQgPSB7XG4gICAgICBhY3RpdmU6IHRydWUsXG4gICAgICBmcm9tOiBodWIsXG4gICAgICB0bzogZGVzdGluYXRpb24sXG4gICAgICBwb2ludHMsXG4gICAgICBlbGFwc2VkOiAwLFxuICAgICAgZHVyYXRpb24sXG4gICAgICBzdWNjZXNzLFxuICAgICAgYXJyaXZlZDogZmFsc2UsXG4gICAgICBsaW5nZXJFbGFwc2VkOiAwLFxuICAgICAgb25BcnJpdmU6ICgpID0+IHtcbiAgICAgICAgaWYgKHN1Y2Nlc3MpIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJSYWRhclBpbmcoZGVzdGluYXRpb24sIHRydWUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMudHJpZ2dlcldyb25nRmxhcmUoZGVzdGluYXRpb24sIHN3YXBwZWROUywgc3dhcHBlZEVXKTtcbiAgICAgICAgfVxuICAgICAgICBvbkFycml2ZSgpO1xuICAgICAgfSxcbiAgICAgIG9uQ29tcGxldGUsXG4gICAgfTtcbiAgfVxuXG4gIGNsZWFyRmxpZ2h0QXJjKCk6IHZvaWQge1xuICAgIHdoaWxlICh0aGlzLmZsaWdodEFyY0dyb3VwLmNoaWxkcmVuLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmZsaWdodEFyY0dyb3VwLmNoaWxkcmVuLnBvcCgpITtcbiAgICAgIGlmIChjIGluc3RhbmNlb2YgVEhSRUUuTWVzaCkge1xuICAgICAgICBjLmdlb21ldHJ5LmRpc3Bvc2UoKTtcbiAgICAgICAgKGMubWF0ZXJpYWwgYXMgVEhSRUUuTWF0ZXJpYWwpLmRpc3Bvc2UoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJSYWRhclBpbmcoY29vcmQ6IExhdExvbiwgaXNTdWNjZXNzOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gbGF0TG9uVG9WZWMzKGNvb3JkLmxhdCwgY29vcmQubG9uLCBHTE9CRV9SQURJVVMgKyAwLjA0NSk7XG4gICAgdGhpcy5waW5nR3JvdXAucG9zaXRpb24uY29weShwb3MpO1xuICAgIHRoaXMucGluZ0dyb3VwLmxvb2tBdChwb3MuY2xvbmUoKS5tdWx0aXBseVNjYWxhcigyKSk7XG4gICAgdGhpcy5waW5nR3JvdXAudmlzaWJsZSA9IHRydWU7XG4gICAgdGhpcy5waW5nVGltZXIgPSAxLjQ7XG4gICAgdGhpcy5waW5nSXNTdWNjZXNzID0gaXNTdWNjZXNzO1xuICAgICh0aGlzLnBpbmdSaW5nLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKS5jb2xvci5zZXRIZXgoXG4gICAgICBpc1N1Y2Nlc3MgPyAweDI2ZTY4YSA6IDB4ZmY0NzU3XG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlcldyb25nRmxhcmUoY29vcmQ6IExhdExvbiwgc3dhcHBlZE5TOiBib29sZWFuLCBzd2FwcGVkRVc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBwb3MgPSBsYXRMb25Ub1ZlYzMoY29vcmQubGF0LCBjb29yZC5sb24sIEdMT0JFX1JBRElVUyArIDAuMDcpO1xuICAgIHRoaXMud3JvbmdGbGFyZUdyb3VwLnBvc2l0aW9uLmNvcHkocG9zKTtcbiAgICB0aGlzLndyb25nRmxhcmVHcm91cC5sb29rQXQocG9zLmNsb25lKCkubXVsdGlwbHlTY2FsYXIoMikpO1xuICAgIHRoaXMud3JvbmdGbGFyZUdyb3VwLnZpc2libGUgPSB0cnVlO1xuICAgIHRoaXMud3JvbmdGbGFyZVRpbWVyID0gMi4wO1xuICAgIHRoaXMudHJpZ2dlclJhZGFyUGluZyhjb29yZCwgZmFsc2UpO1xuICAgIGlmIChzd2FwcGVkTlMpIHRoaXMuZXF1YXRvclB1bHNlID0gMi40O1xuICAgIGlmIChzd2FwcGVkRVcpIHRoaXMucHJpbWVQdWxzZSA9IDIuNDtcbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyLCBpc1RpdGxlU2NyZWVuOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuXG4gICAgLy8gU3BpbiBhaXJjcmFmdCBwcm9wZWxsZXJzIGNvbnRpbnVvdXNseVxuICAgIGZvciAoY29uc3QgcHJvcCBvZiB0aGlzLnBsYW5lUHJvcHMpIHtcbiAgICAgIHByb3Aucm90YXRpb24ueiArPSBkdCAqIDM2O1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBob2xvZ3JhcGhpYyBiZXplbCBkcmlmdFxuICAgIHRoaXMuYmV6ZWxHcm91cC5yb3RhdGlvbi55ICs9IGR0ICogMC4wNjtcblxuICAgIC8vIEVxdWF0b3IgLyBQcmltZSBNZXJpZGlhbiBlZHVjYXRpb25hbCBoaWdobGlnaHQgcHVsc2Ugb24gaGVtaXNwaGVyZSBzd2Fwc1xuICAgIGlmICh0aGlzLmVxdWF0b3JQdWxzZSA+IDApIHtcbiAgICAgIHRoaXMuZXF1YXRvclB1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5lcXVhdG9yUHVsc2UgLSBkdCk7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLnRpbWUgKiAxNCkgKiAwLjQ1ICogKHRoaXMuZXF1YXRvclB1bHNlIC8gMi40KTtcbiAgICAgIHRoaXMuZXF1YXRvck1lc2guc2NhbGUuc2V0KDEsIHB1bHNlICogMS40LCAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lcXVhdG9yTWVzaC5zY2FsZS5zZXQoMSwgMSwgMSk7XG4gICAgfVxuICAgIGlmICh0aGlzLnByaW1lUHVsc2UgPiAwKSB7XG4gICAgICB0aGlzLnByaW1lUHVsc2UgPSBNYXRoLm1heCgwLCB0aGlzLnByaW1lUHVsc2UgLSBkdCk7XG4gICAgICBjb25zdCBtYXQgPSB0aGlzLnByaW1lTWVyaWRpYW5NZXNoLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICAgICAgbWF0Lm9wYWNpdHkgPSAwLjcyICsgTWF0aC5zaW4odGhpcy50aW1lICogMTQpICogMC4yODtcbiAgICB9IGVsc2Uge1xuICAgICAgKHRoaXMucHJpbWVNZXJpZGlhbk1lc2gubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwpLm9wYWNpdHkgPSAwLjkyO1xuICAgIH1cblxuICAgIC8vIEZvZyBkaXNzaXBhdGlvbiAmIGdyYWR1YWwgcmV0dXJuXG4gICAgZm9yIChjb25zdCBwYXRjaCBvZiB0aGlzLmZvZ1BhdGNoZXMpIHtcbiAgICAgIGlmIChwYXRjaC5zY2FubmVkVGltZXIgPiAwKSB7XG4gICAgICAgIHBhdGNoLnNjYW5uZWRUaW1lciA9IE1hdGgubWF4KDAsIHBhdGNoLnNjYW5uZWRUaW1lciAtIGR0KTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHRhcmdldE9wID0gcGF0Y2guc2Nhbm5lZFRpbWVyID4gMCA/IDAuMTQgOiBwYXRjaC5iYXNlT3BhY2l0eTtcbiAgICAgIHBhdGNoLmN1cnJlbnRPcGFjaXR5ICs9ICh0YXJnZXRPcCAtIHBhdGNoLmN1cnJlbnRPcGFjaXR5KSAqIE1hdGgubWluKDEsIGR0ICogNS41KTtcbiAgICAgIChwYXRjaC5zcHJpdGUubWF0ZXJpYWwgYXMgVEhSRUUuU3ByaXRlTWF0ZXJpYWwpLm9wYWNpdHkgPSBwYXRjaC5jdXJyZW50T3BhY2l0eTtcbiAgICB9XG5cbiAgICAvLyBSYWRhciBwaW5nIHJpbmcgZXhwYW5zaW9uXG4gICAgaWYgKHRoaXMucGluZ1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5waW5nVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnBpbmdUaW1lciAtIGR0KTtcbiAgICAgIGNvbnN0IHByb2dyZXNzID0gMSAtIHRoaXMucGluZ1RpbWVyIC8gMS40O1xuICAgICAgY29uc3Qgc2NhbGUgPSAxICsgcHJvZ3Jlc3MgKiAodGhpcy5waW5nSXNTdWNjZXNzID8gNS4yIDogMy42KTtcbiAgICAgIHRoaXMucGluZ1Jpbmcuc2NhbGUuc2V0U2NhbGFyKHNjYWxlKTtcbiAgICAgICh0aGlzLnBpbmdSaW5nLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKS5vcGFjaXR5ID0gKDEgLSBwcm9ncmVzcykgKiAwLjkyO1xuICAgICAgaWYgKHRoaXMucGluZ1RpbWVyID09PSAwKSB0aGlzLnBpbmdHcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gV3Jvbmcgb2NlYW4gWCBmbGFyZSBmYWRlXG4gICAgaWYgKHRoaXMud3JvbmdGbGFyZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy53cm9uZ0ZsYXJlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLndyb25nRmxhcmVUaW1lciAtIGR0KTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRoaXMudGltZSAqIDE2KSAqIDAuMTQ7XG4gICAgICB0aGlzLndyb25nRmxhcmVHcm91cC5zY2FsZS5zZXRTY2FsYXIocHVsc2UpO1xuICAgICAgaWYgKHRoaXMud3JvbmdGbGFyZVRpbWVyID09PSAwKSB0aGlzLndyb25nRmxhcmVHcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIFJlc2N1ZSBGbGlnaHQgQW5pbWF0aW9uIE9SIEFtYmllbnQgUGF0cm9sIG9uIFRpdGxlIC8gSWRsZVxuICAgIGlmICh0aGlzLmZsaWdodCAmJiB0aGlzLmZsaWdodC5hY3RpdmUpIHtcbiAgICAgIGNvbnN0IGYgPSB0aGlzLmZsaWdodDtcbiAgICAgIGlmICghZi5hcnJpdmVkKSB7XG4gICAgICAgIGYuZWxhcHNlZCArPSBkdDtcbiAgICAgICAgY29uc3QgdCA9IE1hdGgubWluKDEsIGYuZWxhcHNlZCAvIGYuZHVyYXRpb24pO1xuICAgICAgICBjb25zdCBlYXNlZCA9IHQgPCAwLjUgPyAyICogdCAqIHQgOiAxIC0gTWF0aC5wb3coLTIgKiB0ICsgMiwgMikgLyAyO1xuICAgICAgICBjb25zdCBpZHhGbG9hdCA9IGVhc2VkICogKGYucG9pbnRzLmxlbmd0aCAtIDEpO1xuICAgICAgICBjb25zdCBpMCA9IE1hdGgubWluKGYucG9pbnRzLmxlbmd0aCAtIDIsIE1hdGguZmxvb3IoaWR4RmxvYXQpKTtcbiAgICAgICAgY29uc3QgZnJhYyA9IGlkeEZsb2F0IC0gaTA7XG4gICAgICAgIGNvbnN0IHBvcyA9IGYucG9pbnRzW2kwXS5jbG9uZSgpLmxlcnAoZi5wb2ludHNbaTAgKyAxXSwgZnJhYyk7XG4gICAgICAgIGNvbnN0IG5leHRQb3MgPSBmLnBvaW50c1tNYXRoLm1pbihmLnBvaW50cy5sZW5ndGggLSAxLCBpMCArIDEpXTtcbiAgICAgICAgY29uc3QgdXAgPSBwb3MuY2xvbmUoKS5ub3JtYWxpemUoKTtcblxuICAgICAgICB0aGlzLnBsYW5lR3JvdXAucG9zaXRpb24uY29weShwb3MpO1xuICAgICAgICB0aGlzLnBsYW5lR3JvdXAudXAuY29weSh1cCk7XG4gICAgICAgIHRoaXMucGxhbmVHcm91cC5sb29rQXQobmV4dFBvcyk7XG5cbiAgICAgICAgaWYgKHQgPj0gMSkge1xuICAgICAgICAgIGYuYXJyaXZlZCA9IHRydWU7XG4gICAgICAgICAgZi5vbkFycml2ZT8uKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEJyaWVmIHZpY3RvcnkgLyBtaXNzIGNpcmNsZSBvdmVyIGRlc3RpbmF0aW9uXG4gICAgICAgIGYubGluZ2VyRWxhcHNlZCArPSBkdDtcbiAgICAgICAgY29uc3QgY2VudGVyID0gbGF0TG9uVG9WZWMzKGYudG8ubGF0LCBmLnRvLmxvbiwgR0xPQkVfUkFESVVTICsgMC4zNSk7XG4gICAgICAgIGNvbnN0IG5vcm1hbCA9IGNlbnRlci5jbG9uZSgpLm5vcm1hbGl6ZSgpO1xuICAgICAgICBjb25zdCB0YW5nZW50QSA9IG5ldyBUSFJFRS5WZWN0b3IzKDAsIDEsIDApLmNyb3NzKG5vcm1hbCk7XG4gICAgICAgIGlmICh0YW5nZW50QS5sZW5ndGhTcSgpIDwgMC4wMSkgdGFuZ2VudEEuc2V0KDEsIDAsIDApLmNyb3NzKG5vcm1hbCk7XG4gICAgICAgIHRhbmdlbnRBLm5vcm1hbGl6ZSgpO1xuICAgICAgICBjb25zdCB0YW5nZW50QiA9IG5vcm1hbC5jbG9uZSgpLmNyb3NzKHRhbmdlbnRBKS5ub3JtYWxpemUoKTtcblxuICAgICAgICBjb25zdCBhbmcgPSBmLmxpbmdlckVsYXBzZWQgKiA0LjI7XG4gICAgICAgIGNvbnN0IHJPcmJpdCA9IDAuMzQ7XG4gICAgICAgIGNvbnN0IHBvcyA9IGNlbnRlclxuICAgICAgICAgIC5jbG9uZSgpXG4gICAgICAgICAgLmFkZFNjYWxlZFZlY3Rvcih0YW5nZW50QSwgTWF0aC5jb3MoYW5nKSAqIHJPcmJpdClcbiAgICAgICAgICAuYWRkU2NhbGVkVmVjdG9yKHRhbmdlbnRCLCBNYXRoLnNpbihhbmcpICogck9yYml0KTtcbiAgICAgICAgY29uc3QgYWhlYWQgPSBjZW50ZXJcbiAgICAgICAgICAuY2xvbmUoKVxuICAgICAgICAgIC5hZGRTY2FsZWRWZWN0b3IodGFuZ2VudEEsIE1hdGguY29zKGFuZyArIDAuMjUpICogck9yYml0KVxuICAgICAgICAgIC5hZGRTY2FsZWRWZWN0b3IodGFuZ2VudEIsIE1hdGguc2luKGFuZyArIDAuMjUpICogck9yYml0KTtcblxuICAgICAgICB0aGlzLnBsYW5lR3JvdXAucG9zaXRpb24uY29weShwb3MpO1xuICAgICAgICB0aGlzLnBsYW5lR3JvdXAudXAuY29weShub3JtYWwpO1xuICAgICAgICB0aGlzLnBsYW5lR3JvdXAubG9va0F0KGFoZWFkKTtcblxuICAgICAgICBjb25zdCBsaW5nZXJEdXIgPSBmLnN1Y2Nlc3MgPyAxLjE1IDogMS4wNTtcbiAgICAgICAgaWYgKGYubGluZ2VyRWxhcHNlZCA+PSBsaW5nZXJEdXIpIHtcbiAgICAgICAgICBmLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMuZmxpZ2h0ID0gbnVsbDtcbiAgICAgICAgICB0aGlzLmNsZWFyRmxpZ2h0QXJjKCk7XG4gICAgICAgICAgZi5vbkNvbXBsZXRlPy4oKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBHZW50bGUgcGF0cm9sIGZsaWdodCBhcm91bmQgdGhlIGdsb2JlIChrZWVwcyB0aXRsZSAmIGlkbGUgZ2xvYmUgYWxpdmUpXG4gICAgICB0aGlzLnBhdHJvbEFuZ2xlICs9IGR0ICogKGlzVGl0bGVTY3JlZW4gPyAwLjM1IDogMC4yNSk7XG4gICAgICBjb25zdCBsYXQgPSBNYXRoLnNpbih0aGlzLnBhdHJvbEFuZ2xlICogMC43KSAqIDMyO1xuICAgICAgY29uc3QgbG9uID0gKCh0aGlzLnBhdHJvbEFuZ2xlICogNDIpICUgMzYwKSAtIDE4MDtcbiAgICAgIGNvbnN0IG5leHRMYXQgPSBNYXRoLnNpbigodGhpcy5wYXRyb2xBbmdsZSArIDAuMDQpICogMC43KSAqIDMyO1xuICAgICAgY29uc3QgbmV4dExvbiA9ICgoKHRoaXMucGF0cm9sQW5nbGUgKyAwLjA0KSAqIDQyKSAlIDM2MCkgLSAxODA7XG4gICAgICBjb25zdCBwb3MgPSBsYXRMb25Ub1ZlYzMobGF0LCBsb24sIEdMT0JFX1JBRElVUyArIDAuNDIpO1xuICAgICAgY29uc3QgYWhlYWQgPSBsYXRMb25Ub1ZlYzMobmV4dExhdCwgbmV4dExvbiwgR0xPQkVfUkFESVVTICsgMC40Mik7XG4gICAgICB0aGlzLnBsYW5lR3JvdXAucG9zaXRpb24uY29weShwb3MpO1xuICAgICAgdGhpcy5wbGFuZUdyb3VwLnVwLmNvcHkocG9zLmNsb25lKCkubm9ybWFsaXplKCkpO1xuICAgICAgdGhpcy5wbGFuZUdyb3VwLmxvb2tBdChhaGVhZCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgZm9ybWF0Q29vcmRzIH0gZnJvbSAnLi9nZW8uanMnO1xuaW1wb3J0IHR5cGUgeyBMYXRMb24sIE1pc3Npb24sIFNjcmVlblN0YXRlIH0gZnJvbSAnLi90eXBlcy5qcyc7XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZ2FtZW92ZXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bkRpc3BhdGNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1kaXNwYXRjaCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGh1ZENhbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNhbGwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkUmVzY3VlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmVzY3VlcycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkRnVlbFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWZ1ZWwtdGV4dCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRGdWVsQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1mdWVsLWJhcicpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHNvc0NhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc29zLWNhcmQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc29zQ2FsbHNpZ24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc29zLWNhbGxzaWduJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHNvc1Zlc3NlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzb3MtdmVzc2VsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHNvc0Nvb3JkcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzb3MtY29vcmRzJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHNvc1RhZ3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc29zLXRhZ3MnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVzY3VlU3RhbXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzY3VlLXN0YW1wJykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgcmVhZG91dE1vZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVhZG91dC1tb2RlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHJlYWRvdXRDb29yZHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVhZG91dC1jb29yZHMnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgY29udHJvbEhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGZlZWRiYWNrQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhbm5lcicpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHN1bVJlc2N1ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXJlc2N1ZXMnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3VtQWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWFjY3VyYWN5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zY29yZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdW1IaWdoc2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWhpZ2hzY29yZScpITtcblxuICBwcml2YXRlIGZlZWRiYWNrVGltZXIgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczoge1xuICAgIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gICAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICAgIG9uRGlzcGF0Y2g6ICgpID0+IHZvaWQ7XG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICB9KSB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNhbGxiYWNrcy5vblN0YXJ0KTtcbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjYWxsYmFja3Mub25SZXN0YXJ0KTtcbiAgICB0aGlzLmJ0bkRpc3BhdGNoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2FsbGJhY2tzLm9uRGlzcGF0Y2gpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNhbGxiYWNrcy5vblRvZ2dsZU11dGUpO1xuXG4gICAgLy8gQ29hcnNlLXBvaW50ZXIgKHBob25lL3RhYmxldCkgY29weSBhZGFwdGF0aW9uXG4gICAgaWYgKHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMpIHtcbiAgICAgIHRoaXMuY29udHJvbEhpbnQudGV4dENvbnRlbnQgPSAnRHJhZyBnbG9iZSB0byBzcGluIFx1MjAyMiBUYXAgZ2xvYmUgdG8gcGluIFx1MjAyMiBUYXAgRGlzcGF0Y2gnO1xuICAgIH1cbiAgfVxuXG4gIG1hcmtSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC5kYXRhc2V0LmdhdGUgPSAncmVhZHknO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU1RBUlQgU0hJRlQnO1xuICB9XG5cbiAgc2V0U2NyZWVuKHNjcmVlbjogU2NyZWVuU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzY3JlZW4gPT09ICdwbGF5aW5nJyk7XG4gIH1cblxuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gIH1cblxuICB1cGRhdGVTdGF0cyhwYXJhbXM6IHtcbiAgICBjYWxsTnVtYmVyOiBudW1iZXI7XG4gICAgcmVzY3VlczogbnVtYmVyO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gICAgc3RyZWFrOiBudW1iZXI7XG4gICAgZnVlbDogbnVtYmVyO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy5odWRDYWxsLnRleHRDb250ZW50ID0gYCMke3BhcmFtcy5jYWxsTnVtYmVyfWA7XG4gICAgdGhpcy5odWRSZXNjdWVzLnRleHRDb250ZW50ID0gU3RyaW5nKHBhcmFtcy5yZXNjdWVzKTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHBhcmFtcy5zY29yZSk7XG4gICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBgJHtwYXJhbXMuc3RyZWFrfXhgO1xuXG4gICAgY29uc3QgcGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHBhcmFtcy5mdWVsKSkpO1xuICAgIHRoaXMuaHVkRnVlbFRleHQudGV4dENvbnRlbnQgPSBgJHtwY3R9JWA7XG4gICAgdGhpcy5odWRGdWVsQmFyLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuaHVkRnVlbEJhci5jbGFzc0xpc3QudG9nZ2xlKCdsb3cnLCBwY3QgPD0gNTAgJiYgcGN0ID4gMjUpO1xuICAgIHRoaXMuaHVkRnVlbEJhci5jbGFzc0xpc3QudG9nZ2xlKCdjcml0aWNhbCcsIHBjdCA8PSAyNSk7XG4gIH1cblxuICB1cGRhdGVNaXNzaW9uKG1pc3Npb246IE1pc3Npb24sIGRyaWZ0aW5nID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnNvc0NhbGxzaWduLnRleHRDb250ZW50ID0gYENBTExTSUdOICR7bWlzc2lvbi5jYWxsc2lnbn1gO1xuICAgIHRoaXMuc29zVmVzc2VsLnRleHRDb250ZW50ID0gbWlzc2lvbi52ZXNzZWw7XG5cbiAgICBjb25zdCBsYSA9IE1hdGgucm91bmQoTWF0aC5hYnMobWlzc2lvbi5sYXQpKTtcbiAgICBjb25zdCBsbyA9IE1hdGgucm91bmQoTWF0aC5hYnMobWlzc2lvbi5sb24pKTtcbiAgICBjb25zdCBucyA9IG1pc3Npb24ubGF0ID49IDAgPyAnTicgOiAnUyc7XG4gICAgY29uc3QgZXcgPSBtaXNzaW9uLmxvbiA+PSAwID8gJ0UnIDogJ1cnO1xuICAgIHRoaXMuc29zQ29vcmRzLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImxhdC1wYXJ0XCI+JHtsYX1cdTAwQjAgJHtuc308L3NwYW4+LCA8c3BhbiBjbGFzcz1cImxvbi1wYXJ0XCI+JHtsb31cdTAwQjAgJHtld308L3NwYW4+YDtcblxuICAgIGNvbnN0IHRhZ3M6IHN0cmluZ1tdID0gW107XG4gICAgaWYgKG1pc3Npb24udHV0b3JpYWxIaW50KSB7XG4gICAgICB0YWdzLnB1c2goYDxzcGFuIGNsYXNzPVwiZW52LXRhZyBoaW50XCI+JHttaXNzaW9uLnR1dG9yaWFsSGludH08L3NwYW4+YCk7XG4gICAgfVxuICAgIGlmIChtaXNzaW9uLmhhc0ZvZykge1xuICAgICAgdGFncy5wdXNoKCc8c3BhbiBjbGFzcz1cImVudi10YWcgZm9nXCI+REVOU0UgRk9HIFx1MjAxNCBTQ0FOIFJFR0lPTjwvc3Bhbj4nKTtcbiAgICB9XG4gICAgaWYgKG1pc3Npb24uaGFzQ3VycmVudCkge1xuICAgICAgdGFncy5wdXNoKFxuICAgICAgICBkcmlmdGluZ1xuICAgICAgICAgID8gJzxzcGFuIGNsYXNzPVwiZW52LXRhZyBjdXJyZW50XCI+T0NFQU4gQ1VSUkVOVCBcdTIwMTQgRFJJRlRJTkchPC9zcGFuPidcbiAgICAgICAgICA6ICc8c3BhbiBjbGFzcz1cImVudi10YWcgY3VycmVudFwiPk9DRUFOIENVUlJFTlQgQUNUSVZFPC9zcGFuPidcbiAgICAgICk7XG4gICAgfVxuICAgIHRoaXMuc29zVGFncy5pbm5lckhUTUwgPSB0YWdzLmpvaW4oJycpO1xuICB9XG5cbiAgc2V0U3RhbXBlZChzdGFtcGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5yZXNjdWVTdGFtcC5jbGFzc0xpc3QudG9nZ2xlKCdzdGFtcGVkJywgc3RhbXBlZCk7XG4gICAgdGhpcy5zb3NDYXJkLmNsYXNzTGlzdC50b2dnbGUoJ3Jlc2N1ZWQnLCBzdGFtcGVkKTtcbiAgfVxuXG4gIHVwZGF0ZVJlYWRvdXQoY29vcmQ6IExhdExvbiB8IG51bGwsIGlzUGlubmVkOiBib29sZWFuLCBjYW5EaXNwYXRjaDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghY29vcmQpIHtcbiAgICAgIHRoaXMucmVhZG91dE1vZGUudGV4dENvbnRlbnQgPSAnQWltIEN1cnNvcic7XG4gICAgICB0aGlzLnJlYWRvdXRDb29yZHMudGV4dENvbnRlbnQgPSAnLS1cdTAwQjAgTiwgLS1cdTAwQjAgRSc7XG4gICAgICB0aGlzLnJlYWRvdXRDb29yZHMuY2xhc3NMaXN0LnJlbW92ZSgncGlubmVkJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVhZG91dE1vZGUudGV4dENvbnRlbnQgPSBpc1Bpbm5lZCA/ICdQaW5uZWQgVGFyZ2V0JyA6ICdBaW0gQ3Vyc29yJztcbiAgICAgIHRoaXMucmVhZG91dENvb3Jkcy50ZXh0Q29udGVudCA9IGZvcm1hdENvb3Jkcyhjb29yZC5sYXQsIGNvb3JkLmxvbik7XG4gICAgICB0aGlzLnJlYWRvdXRDb29yZHMuY2xhc3NMaXN0LnRvZ2dsZSgncGlubmVkJywgaXNQaW5uZWQpO1xuICAgIH1cbiAgICB0aGlzLmJ0bkRpc3BhdGNoLmRpc2FibGVkID0gIWNhbkRpc3BhdGNoO1xuICB9XG5cbiAgc2hvd0ZlZWRiYWNrKG1lc3NhZ2U6IHN0cmluZywga2luZDogJ3N1Y2Nlc3MnIHwgJ2Vycm9yJyB8ICdpbmZvJywgZHVyYXRpb25TZWMgPSAzLjIpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7a2luZH1gO1xuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IGR1cmF0aW9uU2VjO1xuICB9XG5cbiAgY2xlYXJGZWVkYmFjaygpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTmFtZSA9ICcnO1xuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IDA7XG4gIH1cblxuICBzaG93U3VtbWFyeShwYXJhbXM6IHtcbiAgICByZXNjdWVzOiBudW1iZXI7XG4gICAgYXR0ZW1wdHM6IG51bWJlcjtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGhpZ2hTY29yZTogbnVtYmVyO1xuICB9KTogdm9pZCB7XG4gICAgY29uc3QgYWNjID0gcGFyYW1zLmF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHBhcmFtcy5yZXNjdWVzIC8gcGFyYW1zLmF0dGVtcHRzKSAqIDEwMCkgOiAwO1xuICAgIHRoaXMuc3VtUmVzY3Vlcy50ZXh0Q29udGVudCA9IFN0cmluZyhwYXJhbXMucmVzY3Vlcyk7XG4gICAgdGhpcy5zdW1BY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke2FjY30lYDtcbiAgICB0aGlzLnN1bVNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHBhcmFtcy5zY29yZSk7XG4gICAgdGhpcy5zdW1IaWdoc2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcocGFyYW1zLmhpZ2hTY29yZSk7XG4gIH1cblxuICB0aWNrKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5mZWVkYmFja1RpbWVyIC0gZHQpO1xuICAgICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciA9PT0gMCkge1xuICAgICAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgV2FybXVwT3B0aW9ucyB7XG4gIHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBzY2VuZTogVEhSRUUuU2NlbmU7XG4gIGNhbWVyYTogVEhSRUUuQ2FtZXJhO1xuICB0ZXh0dXJlcz86IFRIUkVFLlRleHR1cmVbXTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHdhcm11cFNoYWRlcnMoe1xuICByZW5kZXJlcixcbiAgc2NlbmUsXG4gIGNhbWVyYSxcbiAgdGV4dHVyZXMgPSBbXSxcbn06IFdhcm11cE9wdGlvbnMpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc2F2ZWRTdGF0ZTogQXJyYXk8e1xuICAgIG9iajogVEhSRUUuT2JqZWN0M0Q7XG4gICAgdmlzaWJsZTogYm9vbGVhbjtcbiAgICBmcnVzdHVtQ3VsbGVkOiBib29sZWFuO1xuICB9PiA9IFtdO1xuXG4gIGNvbnN0IGxpdmVWaXNpYmxlTGlnaHRzID0gbmV3IFNldDxUSFJFRS5MaWdodD4oKTtcbiAgc2NlbmUudHJhdmVyc2VWaXNpYmxlKChvYmopID0+IHtcbiAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuTGlnaHQpIGxpdmVWaXNpYmxlTGlnaHRzLmFkZChvYmopO1xuICB9KTtcblxuICB0cnkge1xuICAgIHNjZW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5MaWdodCkge1xuICAgICAgICBpZiAob2JqLnZpc2libGUgJiYgIWxpdmVWaXNpYmxlTGlnaHRzLmhhcyhvYmopKSB7XG4gICAgICAgICAgc2F2ZWRTdGF0ZS5wdXNoKHtcbiAgICAgICAgICAgIG9iaixcbiAgICAgICAgICAgIHZpc2libGU6IG9iai52aXNpYmxlLFxuICAgICAgICAgICAgZnJ1c3R1bUN1bGxlZDogb2JqLmZydXN0dW1DdWxsZWQsXG4gICAgICAgICAgfSk7XG4gICAgICAgICAgb2JqLnZpc2libGUgPSBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuQ2FtZXJhKSByZXR1cm47XG4gICAgICBpZiAoIW9iai52aXNpYmxlIHx8IG9iai5mcnVzdHVtQ3VsbGVkKSB7XG4gICAgICAgIHNhdmVkU3RhdGUucHVzaCh7XG4gICAgICAgICAgb2JqLFxuICAgICAgICAgIHZpc2libGU6IG9iai52aXNpYmxlLFxuICAgICAgICAgIGZydXN0dW1DdWxsZWQ6IG9iai5mcnVzdHVtQ3VsbGVkLFxuICAgICAgICB9KTtcbiAgICAgICAgb2JqLnZpc2libGUgPSB0cnVlO1xuICAgICAgICBvYmouZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCB0ZXggb2YgdGV4dHVyZXMpIHJlbmRlcmVyLmluaXRUZXh0dXJlKHRleCk7XG4gICAgYXdhaXQgcmVuZGVyZXIuY29tcGlsZUFzeW5jKHNjZW5lLCBjYW1lcmEpO1xuICAgIHJlbmRlcmVyLnJlbmRlcihzY2VuZSwgY2FtZXJhKTtcbiAgICBhd2FpdCBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHJlc29sdmUoKSkpO1xuICB9IGZpbmFsbHkge1xuICAgIGZvciAoY29uc3QgZW50cnkgb2Ygc2F2ZWRTdGF0ZSkge1xuICAgICAgZW50cnkub2JqLnZpc2libGUgPSBlbnRyeS52aXNpYmxlO1xuICAgICAgZW50cnkub2JqLmZydXN0dW1DdWxsZWQgPSBlbnRyeS5mcnVzdHVtQ3VsbGVkO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUFBLFlBQVlBLFlBQVc7QUFDdkIsU0FBUyxxQkFBcUI7OztBQ0E5QixTQUFTLFFBQUFDLGFBQVk7OztBQ09kLElBQU0sU0FBUztBQVNmLElBQU0sVUFBVTtBQVdoQixJQUFNLE1BQU07QUFvQlosSUFBTSxZQUFZO0FBYWxCLElBQU0sMkJBQTJCO0FBQ2pDLElBQU0saUJBQWlCO0FBSXZCLElBQU0saUJBQWlCLElBQUksSUFBSSxJQUFJO0FBQ25DLElBQU0sa0JBQWtCLGlCQUFpQjtBQUN6QyxJQUFNLG1CQUFtQjtBQUd6QixJQUFNLG1CQUFtQixvQkFBb0I7QUFJN0MsSUFBTSxrQkFBa0IsS0FBSyxJQUFLLEdBQUcsR0FBSztBQUUxQyxJQUFNLGtCQUFrQix1QkFBUSxpQkFBa0I7QUFFbEQsSUFBTSxrQkFBa0I7QUFBQSxFQUM5QixVQUFVO0FBQUEsRUFDVixVQUFVO0FBQUEsRUFDVixnQkFBZ0I7QUFBQSxFQUNoQixzQkFBc0I7QUFBQSxFQUN0QixnQkFBZ0I7QUFBQSxFQUNoQixZQUFZO0FBQUEsRUFDWixVQUFVO0FBQUEsRUFDVixTQUFTO0FBQUEsRUFDVCxPQUFPO0FBQUEsRUFDUCxDQUFFLGVBQWdCLEdBQUc7QUFDdEI7OztBQzFGTyxTQUFTLFdBQVksYUFBYSxPQUFPLFFBQVM7QUFFeEQsU0FBTyxJQUFJLElBQUksTUFBTyxXQUFZO0FBQ2xDLFNBQU8sSUFBSSxJQUFJLE1BQU8sY0FBYyxDQUFFO0FBQ3RDLFNBQU8sSUFBSSxJQUFJLE1BQU8sY0FBYyxDQUFFO0FBRXRDLFNBQU8sSUFBSSxJQUFJLE1BQU8sY0FBYyxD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LFlBQVksTUFBTSxnQkFBZ0IsS0FBSyxJQUFJLEtBQUssS0FBSztBQUFBLEVBQzNELEVBQUUsSUFBSSxZQUFZLE1BQU0sZ0JBQWdCLEtBQUssS0FBSyxLQUFLLEdBQUc7QUFBQSxFQUMxRCxFQUFFLElBQUksWUFBWSxNQUFNLGVBQWUsS0FBSyxLQUFLLEtBQUssSUFBSTtBQUFBLEVBQzFELEVBQUUsSUFBSSxhQUFhLE1BQU0sZUFBZSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQzVEO0FBV0EsSUFBTSxtQkFBc0M7QUFBQTtBQUFBLEVBRTFDO0FBQUEsSUFDRSxRQUFRO0FBQUEsSUFDUixRQUFRO0FBQUEsSUFDUixLQUFLO0FBQUEsSUFDTCxLQUFLO0FBQUEsSUFDTCxVQUFVO0FBQUEsSUFDVixjQUFjO0FBQUEsRUFDaEI7QUFBQTtBQUFBLEVBRUE7QUFBQSxJQUNFLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLEtBQUs7QUFBQSxJQUNMLEtBQUs7QUFBQSxJQUNMLFVBQVU7QUFBQSxJQUNWLGNBQWM7QUFBQSxFQUNoQjtBQUFBO0FBQUEsRUFFQTtBQUFBLElBQ0UsUUFBUTtBQUFBLElBQ1IsUUFBUTtBQUFBLElBQ1IsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsVUFBVTtBQUFBLEVBQ1o7QUFBQTtBQUFBLEVBRUE7QUFBQSxJQUNFLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLEtBQUs7QUFBQSxJQUNMLEtBQUs7QUFBQSxJQUNMLFVBQVU7QUFBQSxFQUNaO0FBQUE7QUFBQSxFQUVBO0FBQUEsSUFDRSxRQUFRO0FBQUEsSUFDUixRQUFRO0FBQUEsSUFDUixLQUFLO0FBQUEsSUFDTCxLQUFLO0FBQUEsSUFDTCxVQUFVO0FBQUEsRUFDWjtBQUFBO0FBQUEsRUFFQTtBQUFBLElBQ0UsUUFBUTtBQUFBLElBQ1IsUUFBUTtBQUFBLElBQ1IsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsVUFBVTtBQUFBLEVBQ1o7QUFBQTtBQUFBLEVBRUE7QUFBQSxJQUNFLFFBQVE7QUFBQSxJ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QUcsUUFBUSxNQUFNO0FBQUEsSUFDMUM7QUFBQSxJQUNBLElBQUksU0FBaUI7QUFDbkIsWUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxZQUFNLEtBQUssVUFBVTtBQUNyQixlQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBUSxFQUFFO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFFBQVE7QUFDTixlQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0EsU0FBUztBQUNQLGVBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQSxhQUFhO0FBQ1gsaUJBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxjQUFjLEtBQWEsS0FBYTtBQUN0QyxvQkFBYyxLQUFLLEdBQUc7QUFBQSxJQUN4QjtBQUFBLElBQ0EsV0FBVztBQUNULHNCQUFnQjtBQUFBLElBQ2xCO0FBQUEsRUFDRjtBQUNBLFlBQVU7QUFHVixRQUFNLFFBQVEsSUFBVSxhQUFNO0FBQzlCLFdBQVMsUUFBUSxNQUFvQjtBQUNuQywwQkFBc0IsT0FBTztBQUM3QixVQUFNLE9BQU8sSUFBSTtBQUNqQixVQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sU0FBUyxHQUFHLElBQUk7QUFDMUMsYUFBUyxPQUFPO0FBQ2hCLFlBQVEsRUFBRTtBQUNWLGFBQVMsT0FBTyxPQUFPLE1BQU07QUFBQSxFQUMvQjtBQUNBLHdCQUFzQixPQUFPO0FBQy9CO0FBRUEsS0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJUSFJFRSIsICJCb3gzIiwgIm9mZnNldCIsICJjb3VudCIsICJub2RlSW5kZXgzMiIsICJ1aW50MTZBcnJheSIsICJ1aW50MzJBcnJheSIsICJub2RlSW5kZXgxNiIsICJ0ZW1wIiwgIkJveDMiLCAiQm94MyIsICJCb3gzIiwgIkJveDMiLCAiQm94MyIsICJCdWZmZXJBdHRyaWJ1dGUiLCAiVmVjdG9yMyIsICJNYXRyaXg0IiwgIlZlY3RvcjMiLCAiTWF0cml4NCIsICJMaW5lMyIsICJWZWN0b3IzIiwgIlZlY3RvcjIiLCAiTGluZTMiLCAiUGxhbmUiLCAiVmVjdG9yMyIsICJjbG9zZXN0UG9pbnRMaW5lVG9MaW5lIiwgInRlbXAxIiwgInRlbXAyIiwgImNsb3Nlc3RQb2ludHNTZWdtZW50VG9TZWdtZW50IiwgInNwaGVyZUludGVyc2VjdFRyaWFuZ2xlIiwgInRyaWFuZ2xlIiwgIlZlY3RvcjMiLCAiUGxhbmUiLCAiTGluZTMiLCAiVmVjdG9yMiIsICJ0cmlhbmdsZSIsICJWZWN0b3IzIiwgIk1hdHJpeDQiLCAidHJpYW5nbGUiLCAiY2xvc2VzdFBvaW50VG9Qb2ludCIsICJMaW5lMyIsICJWZWN0b3IzIiwgIlZlY3RvcjMiLCAiVmVjdG9yMiIsICJUcmlhbmdsZSIsICJWZWN0b3IyIiwgIlZlY3RvcjMiLCAiVHJpYW5nbGUiLCAidHJpYW5nbGUiLCAiX3RyYXZlcnNlIiwgImJ5dGVPZmZzZXQiLCAidHJpYW5nbGUiLCAiQm94MyIsICJNYXRyaXg0IiwgIkJveDMiLCAiTWF0cml4NCIsICJNYXRyaXg0IiwgIlZlY3RvcjMiLCAiTWF0cml4NCIsICJvYmIiLCAib2JiMiIsICJ0ZW1wMSIsICJWZWN0b3IzIiwgInRyaWFuZ2xlIiwgInRyaWFuZ2xlMiIsICJfdHJhdmVyc2UiLCAiYnl0ZU9mZnNldCIsICJfcmF5Y2FzdCIsICJfeHl6RmllbGRzIiwgIl9yYXljYXN0Rmlyc3QiLCAiQm94MyIsICJNYXRyaXg0IiwgImJvdW5kaW5nQm94IiwgIkJveDMiLCAidHJpYW5nbGUiLCAidHJpYW5nbGUyIiwgImludmVydGVkTWF0IiwgIk1hdHJpeDQiLCAib2JiIiwgIm9iYjIiLCAiX2ludGVyc2VjdHNHZW9tZXRyeSIsICJNYXRyaXg0IiwgIlZlY3RvcjMiLCAidGVtcE1hdHJpeCIsICJNYXRyaXg0IiwgIm9iYiIsICJvYmIyIiwgInRlbXAxIiwgIlZlY3RvcjMiLCAidGVtcDIiLCAidGVtcDMiLCAidGVtcDQiLCAidHJpYW5nbGUiLCAidHJpYW5nbGUyIiwgIlZlY3RvcjMiLCAiTWF0cml4NCIsICJCdWZmZXJBdHRyaWJ1dGUiLCAicm9vdHMiLCAidHJpYW5nbGUiLCAidHJpYW5nbGUyIiwgImJveCIsICJSRVZJU0lPTiIsICJSRVZJU0lPTiIsICJsIiwgIlRIUkVFIiwgIkRFRzJSQUQiLCAiVEhSRUUiXQp9Cg==
