import { useEffect,useRef } from 'react'
const vertexSrc = `
        attribute vec2 position;
        varying vec2 vUv;
        void main() {
          vUv = position * 0.5 + 0.5;
          gl_Position = vec4(position, 0.0, 1.0);
        }
      `;

      const fragmentSrc = `
        precision highp float;
        varying vec2 vUv;
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uSpeed;
        uniform float uScale;
        uniform float uRotation;
        uniform float uNoiseIntensity;
        uniform vec2 uResolution;

        const float e = 2.71828182845904523536;

        float noise(vec2 texCoord) {
          float G = e;
          vec2 r = (G * sin(G * texCoord));
          return fract(r.x * r.y * (1.0 + texCoord.x));
        }

        vec2 rotateUvs(vec2 uv, float angle) {
          float c = cos(angle);
          float s = sin(angle);
          mat2 rot = mat2(c, -s, s, c);
          return rot * uv;
        }

        void main() {
          vec2 aspectUv = vec2(vUv.x, vUv.y * (uResolution.y / uResolution.x));
          float rnd = noise(gl_FragCoord.xy);
          vec2 uv = rotateUvs(aspectUv * uScale, uRotation);
          vec2 tex = uv * uScale;
          float tOffset = uSpeed * uTime;

          tex.y += 0.03 * sin(8.0 * tex.x - tOffset);

          float pattern = 0.6 +
              0.4 * sin(5.0 * (tex.x + tex.y +
                                cos(3.0 * tex.x + 5.0 * tex.y) +
                                0.02 * tOffset) +
                        sin(20.0 * (tex.x + tex.y - 0.1 * tOffset)));

          vec3 col = uColor * pattern - rnd / 15.0 * uNoiseIntensity;
          gl_FragColor = vec4(col, 1.0);
        }
      `;
export function AuthSilkBackground({mirrored=false}:{mirrored?:boolean}){const ref=useRef<HTMLCanvasElement>(null);useEffect(()=>{const canvas=ref.current;if(!canvas)return;const gl=canvas.getContext('webgl');if(!gl)return;const compile=(type:number,source:string)=>{const shader=gl.createShader(type);if(!shader)return null;gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);return null}return shader};const vs=compile(gl.VERTEX_SHADER,vertexSrc),fs=compile(gl.FRAGMENT_SHADER,fragmentSrc);const program=gl.createProgram(),buffer=gl.createBuffer();if(!vs||!fs||!program||!buffer){if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);if(program)gl.deleteProgram(program);if(buffer)gl.deleteBuffer(buffer);return}const dispose=()=>{gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs)};gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){dispose();return}gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);const uniform=(name:string)=>gl.getUniformLocation(program,name);gl.uniform3f(uniform('uColor'),.2627,.3882,.1804);gl.uniform1f(uniform('uSpeed'),5);gl.uniform1f(uniform('uScale'),1);gl.uniform1f(uniform('uRotation'),mirrored?0.45:0);gl.uniform1f(uniform('uNoiseIntensity'),1.5);const resolution=uniform('uResolution'),time=uniform('uTime');const motion=window.matchMedia('(prefers-reduced-motion: reduce)');let raf=0,visible=false;const start=performance.now();const draw=(t:number)=>{gl.uniform1f(time,t);gl.drawArrays(gl.TRIANGLES,0,3)};const resize=()=>{const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(resolution,canvas.width,canvas.height);draw(0)};const frame=(now:number)=>{draw((now-start)/1000);raf=requestAnimationFrame(frame)};const pause=()=>{cancelAnimationFrame(raf);raf=0};const sync=()=>{pause();if(motion.matches)draw(0);else if(visible&&!document.hidden)raf=requestAnimationFrame(frame)};resize();const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:.05}):null;if(observer)observer.observe(canvas);else{visible=true;sync()}window.addEventListener('resize',resize);document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);return()=>{pause();observer?.disconnect();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',sync);motion.removeEventListener('change',sync);dispose()}},[mirrored]);return <canvas ref={ref} className="cp-auth-silk" aria-hidden="true"/>}
