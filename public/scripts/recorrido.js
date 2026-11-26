(() => {
  const start = document.querySelector('#start-3d');
  if (!start) return;
  const wrapper = document.querySelector('#scene-wrapper');
  const container = document.querySelector('#scene');
  const status = document.querySelector('#scene-status');
  let scene;
  let camera;
  let loading = false;
  const clamp = n => Math.max(-4.1, Math.min(4.1, n));
  function move(direction) {
    if (!camera) return;
    if (direction === 'reset') { camera.setAttribute('position', '0 1.6 3'); camera.setAttribute('rotation', '0 0 0'); return; }
    const position = camera.object3D.position;
    const angle = camera.object3D.rotation.y;
    const steps = { forward:[0,-0.45], back:[0,0.45], left:[-0.45,0], right:[0.45,0] };
    const [x,z] = steps[direction] || [0,0];
    position.x = clamp(position.x + x * Math.cos(angle) + z * Math.sin(angle));
    position.z = clamp(position.z + z * Math.cos(angle) - x * Math.sin(angle));
  }
  function showScene() {
    container.innerHTML = `<a-scene embedded vr-mode-ui="enabled: false" inspector="url: " cursor="rayOrigin: mouse" raycaster="objects: .interactive" renderer="antialias: true" background="color: #eee9db">
      <a-entity light="type: ambient; color: #fff; intensity: 0.8"></a-entity><a-entity light="type: directional; intensity: 0.7" position="2 6 4"></a-entity>
      <a-plane rotation="-90 0 0" width="10" height="10" color="#c6b99e"></a-plane>
      <a-box position="0 2 -5" width="10" height="4" depth=".15" color="#eee9df"></a-box>
      <a-box position="-5 2 0" width=".15" height="4" depth="10" color="#e3dfd4"></a-box>
      <a-box position="5 2 0" width=".15" height="4" depth="10" color="#e3dfd4"></a-box>
      <a-box position="0 2 5" width="10" height="4" depth=".15" color="#eee9df"></a-box>
      <a-box position="0 4 0" width="10" height=".1" depth="10" color="#f6f2e8"></a-box>
      <a-entity id="visitor" camera look-controls="touchEnabled: true; magicWindowTrackingEnabled: false" position="0 1.6 3"></a-entity>
    </a-scene>`;
    scene = container.querySelector('a-scene');
    camera = container.querySelector('#visitor');
    const panels = [
      { title:'Leer para comprender', text:'La lectura abre un diálogo entre las historias y la vida.', x:-3.1 },
      { title:'Crear para expresar', text:'La creación da lugar a la voz y a la imaginación.', x:0 },
      { title:'Compartir para construir memoria', text:'Cada historia merece ser escuchada.', x:3.1 }
    ];
    panels.forEach((panel, index) => {
      const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 640;
      const ctx = canvas.getContext('2d'); ctx.fillStyle='#071a41'; ctx.fillRect(0,0,1024,640); ctx.fillStyle='#dcb568'; ctx.fillRect(55,70,120,5);
      ctx.fillStyle='#dcb568'; ctx.font='30px Georgia'; ctx.fillText('PLAN LECTOR  ·  0' + (index+1),55,125);
      ctx.fillStyle='#fffaf0'; ctx.font='44px Georgia';
      const lines = panel.title === 'Compartir para construir memoria' ? ['Compartir para','construir memoria'] : panel.title.split(' para ');
      if(lines.length === 2 && index < 2) { ctx.fillText(lines[0]+' para',55,235); ctx.fillText(lines[1],55,300); } else { lines.forEach((line,i)=>ctx.fillText(line,55,235+i*65)); }
      ctx.fillStyle='#e3daca'; ctx.font='26px sans-serif'; ctx.fillText(panel.text,55,460,900);
      const entity = document.createElement('a-plane'); entity.setAttribute('position', panel.x + ' 2 -4.86'); entity.setAttribute('width','2.7'); entity.setAttribute('height','1.7'); entity.setAttribute('material', 'shader: flat'); entity.setAttribute('src', canvas.toDataURL('image/png')); scene.appendChild(entity);
      entity.classList.add('interactive');
      entity.addEventListener('click', () => {
        document.querySelectorAll('.philosophy-grid article')[index]?.scrollIntoView({ block: 'start' });
      });
    });
    [-3,0,3].forEach((z) => { for (const side of [-1,1]) { const frame=document.createElement('a-box'); frame.setAttribute('position',side*4.87+' 2 '+z); frame.setAttribute('width','.1'); frame.setAttribute('height','1.5'); frame.setAttribute('depth','2'); frame.setAttribute('color','#c8aa6d'); scene.appendChild(frame); } });
    scene.addEventListener('loaded',()=>{status.textContent='Recorrido listo. Usa los controles para moverte.'},{once:true});
  }
  start.addEventListener('click', () => {
    wrapper.hidden=false; start.hidden=true; status.textContent='Cargando el recorrido…';
    if (scene) { wrapper.scrollIntoView({block:'start'}); return; }
    if (loading) return;
    try { const canvas=document.createElement('canvas'); if (!window.WebGLRenderingContext || !(canvas.getContext('webgl2') || canvas.getContext('webgl'))) throw Error(); }
    catch { status.textContent='El recorrido 3D no está disponible en este dispositivo. Los textos se encuentran a continuación.'; return; }
    loading=true; const script=document.createElement('script'); script.src=start.dataset.base+'vendor/aframe.min.js';
    script.onload=()=>{try { showScene(); } catch { status.textContent='No se pudo iniciar el recorrido. Puedes leer los textos a continuación.'; }};
    script.onerror=()=>{loading=false;start.hidden=false;status.textContent='No se pudo cargar el recorrido. Puedes intentarlo de nuevo o leer los textos a continuación.';};
    document.head.appendChild(script);
  });
  wrapper.addEventListener('click',event => { const direction=event.target.dataset.move; if (!direction) return; if(direction==='close'){wrapper.hidden=true;start.hidden=false;start.focus();return;} move(direction); });
  document.addEventListener('keydown',event => { if(wrapper.hidden || !scene || /INPUT|BUTTON|TEXTAREA/.test(event.target.tagName)) return; const keys={ArrowUp:'forward',w:'forward',ArrowDown:'back',s:'back',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'}; const direction=keys[event.key]; if(direction){event.preventDefault();move(direction);} });
})();
