"use strict";

const canvas = document.getElementById("earth");
const gl = canvas.getContext("webgl");
const longitudeInput = document.getElementById("longitude");
const lightInput = document.getElementById("light");
const reliefInput = document.getElementById("relief");
const spinButton = document.getElementById("spin");

let program;
let indexCount;
let angleLocation, lightLocation, reliefLocation;
let longitude = Number(longitudeInput.value);
let spinning = false;
let previousTime;

function makeShader(id, type) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, document.getElementById(id).textContent);
  gl.compileShader(shader);
  return shader;
}

function setAttribute(name, values, size) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
  const location = gl.getAttribLocation(program, name);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(location);
}

function makeEarth() {
  const positions = [];
  const heights = [];
  const texCoords = [];
  const indices = [];
  const rows = 180;
  const columns = 360;

  // 위도와 경도를 1도씩 바꾸며 단위 구의 정점을 만든다.
  for (let row = 0; row <= rows; row++) {
    const latitude = (row - 90) * Math.PI / 180;
    const heightRow = Math.min(row * 2, HEIGHT_ROWS - 1);
    for (let col = 0; col <= columns; col++) {
      const lon = col * Math.PI / 180;
      positions.push(Math.cos(latitude) * Math.sin(lon), Math.sin(latitude),
                     Math.cos(latitude) * Math.cos(lon));

      // 0.5도 자료에서 가장 가까운 칸을 읽는다. 극점과 경도 경계를 이어 준다.
      const heightCol = row === 0 || row === rows ? 0 : (col * 2) % HEIGHT_COLS;
      heights.push(HEIGHTS[heightRow * HEIGHT_COLS + heightCol]);
      texCoords.push(col / columns, row / rows);
    }
  }

  // 인접한 네 정점을 두 삼각형으로 연결한다.
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const a = row * (columns + 1) + col;
      const b = a + 1;
      const c = a + columns + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  setAttribute("position", positions, 3);
  setAttribute("elevation", heights, 1);
  setAttribute("texCoord", texCoords, 2);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  indexCount = indices.length;
}

function terrainColor(height, latitude) {
  if (height < 0) {
    const depth = Math.min(-height / 6000, 1);
    return [25 - 14 * depth, 127 - 57 * depth, 178 - 53 * depth];
  }
  if (Math.abs(latitude) > 75 || height > 3600) return [231, 234, 224];
  if (height > 1300) return [173, 137, 88];
  if (height > 450) return [144, 153, 83];
  return [91, 153, 104];
}

function makeTexture() {
  const pixels = new Uint8Array(HEIGHT_ROWS * HEIGHT_COLS * 4);
  for (let row = 0; row < HEIGHT_ROWS; row++) {
    for (let col = 0; col < HEIGHT_COLS; col++) {
      const i = row * HEIGHT_COLS + col;
      const rgb = terrainColor(HEIGHTS[i], -90 + row / 2);
      pixels.set([rgb[0], rgb[1], rgb[2], 255], i * 4);
    }
  }

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, HEIGHT_COLS, HEIGHT_ROWS, 0,
                gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program, "surface"), 0);
}

function render(time) {
  // 경과 시간을 초로 바꾸고, 회전 중에는 1초에 약 16도 이동한다.
  if (spinning && previousTime !== undefined) {
    longitude += Math.min((time - previousTime) / 1000, 0.1) * 16;
    if (longitude > 180) longitude -= 360;
    longitudeInput.value = Math.round(longitude);
  }
  previousTime = time;

  const light = Number(lightInput.value) * Math.PI / 180;
  gl.uniform1f(angleLocation, -longitude * Math.PI / 180);
  gl.uniform1f(reliefLocation, Number(reliefInput.value));
  gl.uniform3f(lightLocation, Math.sin(light), 0.35, Math.cos(light));
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);

  document.getElementById("longitude-value").textContent = Math.round(longitude) + "°";
  document.getElementById("light-value").textContent = lightInput.value + "°";
  document.getElementById("relief-value").textContent = reliefInput.value + "배";
  requestAnimationFrame(render);
}

function init() {
  program = gl.createProgram();
  gl.attachShader(program, makeShader("vertex-shader", gl.VERTEX_SHADER));
  gl.attachShader(program, makeShader("fragment-shader", gl.FRAGMENT_SHADER));
  gl.linkProgram(program);
  gl.useProgram(program);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0.027, 0.055, 0.114, 1.0);
  gl.enable(gl.DEPTH_TEST);
  makeEarth();
  makeTexture();
  angleLocation = gl.getUniformLocation(program, "angle");
  lightLocation = gl.getUniformLocation(program, "lightDirection");
  reliefLocation = gl.getUniformLocation(program, "relief");

  longitudeInput.addEventListener("input", function () {
    longitude = Number(longitudeInput.value);
    spinning = false;
    spinButton.textContent = "회전 시작";
  });
  spinButton.addEventListener("click", function () {
    spinning = !spinning;
    spinButton.textContent = spinning ? "회전 정지" : "회전 시작";
  });
  requestAnimationFrame(render);
}

init();
