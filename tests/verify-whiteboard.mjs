import assert from "node:assert/strict";
import { readBoardMessage, MAX_STROKES, MAX_BOARD_POINTS, MAX_STROKE_POINTS } from "../lib/files/whiteboard.ts";

const stroke = {color:"#4ab7df",size:4,eraser:false,points:[{x:0,y:0},{x:800,y:500}]};
for (const frame of [{type:"clear"}, {type:"stroke",stroke}, {type:"state",strokes:[stroke]}]) assert.deepEqual(readBoardMessage(frame),frame);
const invalid = [
  null, {type:"unknown"}, {type:"stroke"}, {type:"state",strokes:{}},
  {type:"state",strokes:Array(MAX_STROKES + 1).fill(stroke)},
  ...[{points:[]},{points:[{x:Infinity,y:1}]},{points:[{x:4,y:-1}]},{size:999},{eraser:"yes"},{color:"transparent"},
    {points:Array(MAX_STROKE_POINTS + 1).fill({x:1,y:1})}].map(change => ({type:"stroke",stroke:{...stroke,...change}})),
  {type:"state",strokes:Array(Math.ceil(MAX_BOARD_POINTS / MAX_STROKE_POINTS) + 1).fill({...stroke,points:Array(MAX_STROKE_POINTS).fill({x:1,y:1})})},
];
for (const message of invalid) assert.throws(() => readBoardMessage(message));
console.log("Whiteboard protocol: 3 valid message types and " + invalid.length + " malformed or oversized messages passed.");
