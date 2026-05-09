/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Operation = 'plus' | 'minus' | 'multiply';

export interface Expression {
  val1: number;
  op: Operation | 'none';
  val2?: number;
}

export interface Problem {
  left: Expression;
  right: Expression;
  answerIndex: number; // 0-3 for single, or 4 for double
  correctValue: number;
  correctValue2?: number; // For double variable levels
  isDoubleVar?: boolean;
}

export function generateProblem(levelId: number, max: number): Problem {
  const getRandomInt = (min: number, maxVal: number) => Math.floor(Math.random() * (maxVal - min + 1)) + min;

  const generateExpression = (target: number, useMultiply = false) => {
    if (useMultiply) {
      const v1 = getRandomInt(2, 5);
      const v2 = getRandomInt(2, 6);
      const finalTarget = v1 * v2;
      return { val1: v1, op: 'multiply' as const, val2: v2, result: finalTarget };
    }
    const op: Operation = Math.random() > 0.5 ? 'plus' : 'minus';
    let v1: number, v2: number;
    if (op === 'plus') {
      v2 = getRandomInt(0, target);
      v1 = target - v2;
    } else {
      v2 = getRandomInt(0, 10);
      v1 = target + v2;
    }
    return { val1: v1, op, val2: v2, result: target };
  };

  if (levelId === 1) {
    const result = getRandomInt(4, 12);
    const eq = generateExpression(result);
    // Hide one of the side values
    const answerIndex = Math.random() > 0.5 ? 0 : 1;
    return {
      left: { val1: eq.val1, op: eq.op, val2: eq.val2 },
      right: { val1: result, op: 'none' },
      answerIndex,
      correctValue: answerIndex === 0 ? eq.val1 : eq.val2!
    };
  }

  if (levelId === 2) {
    // Level 2: Very simple balanced expressions (result 5-12)
    const target = getRandomInt(5, 12);
    const leftEq = generateExpression(target);
    const rightEq = Math.random() > 0.5 
      ? { val1: target, op: 'none' as const, val2: undefined, result: target } 
      : generateExpression(target);

    // Hide one value
    const availableIndices = rightEq.op === 'none' ? [0, 1] : [0, 1, 2, 3];
    const answerIndex = availableIndices[getRandomInt(0, availableIndices.length - 1)];
    
    let correctValue: number;
    if (answerIndex === 0) correctValue = leftEq.val1;
    else if (answerIndex === 1) correctValue = leftEq.val2!;
    else if (answerIndex === 2) correctValue = rightEq.val1;
    else correctValue = rightEq.val2!;

    return {
      left: { val1: leftEq.val1, op: leftEq.op, val2: leftEq.val2 },
      right: { val1: rightEq.val1, op: rightEq.op, val2: rightEq.val2 },
      answerIndex,
      correctValue
    };
  }

  if (levelId === 4 || levelId === 5) {
    // Level 4/5: Multiple Unknowns
    const targetSeed = levelId === 5 ? getRandomInt(10, 30) : getRandomInt(6, 15);
    const leftEq = generateExpression(targetSeed, levelId === 5 && Math.random() > 0.5);
    const rightEq = generateExpression(leftEq.result);

    // Hide val2 for both sides (Index 1 and Index 3)
    return {
      left: { val1: leftEq.val1, op: leftEq.op, val2: leftEq.val2 },
      right: { val1: rightEq.val1, op: rightEq.op, val2: rightEq.val2 },
      answerIndex: 4,
      isDoubleVar: true,
      correctValue: leftEq.val2!,
      correctValue2: rightEq.val2!
    };
  }

  // Level 3 or generic balanced
  const targetSeed = getRandomInt(15, 40);
  const leftEq = generateExpression(targetSeed);
  const rightEq = generateExpression(leftEq.result);
  const answerIndex = getRandomInt(0, 3);
  
  let correctValue: number;
  if (answerIndex === 0) correctValue = leftEq.val1;
  else if (answerIndex === 1) correctValue = leftEq.val2!;
  else if (answerIndex === 2) correctValue = rightEq.val1;
  else correctValue = rightEq.val2!;

  return {
    left: { val1: leftEq.val1, op: leftEq.op, val2: leftEq.val2 },
    right: { val1: rightEq.val1, op: rightEq.op, val2: rightEq.val2 },
    answerIndex,
    correctValue
  };
}
