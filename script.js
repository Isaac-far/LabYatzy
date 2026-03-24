const rotaciones = [
  { rx: '0deg',   ry: '0deg' },
  { rx: '0deg',   ry: '180deg' },
  { rx: '0deg',   ry: '-90deg' },
  { rx: '0deg',   ry: '90deg' },
  { rx: '-90deg', ry: '0deg' },
  { rx: '90deg',  ry: '0deg' },
];

let valores = [null, null, null, null, null];
let partidaActiva = false;
let puntajes = {};

const CATEGORIAS_NUMEROS = ['seleccion1','seleccion2','seleccion3','seleccion4','seleccion5','seleccion6'];
const CATEGORIAS_COMODIN = ['triple','cuadruple','dosPlusTres','escalaCorta','escalaLarga','yahtzee','suerte'];

function iniciarPartida() {
  partidaActiva = true;
  valores = [null, null, null, null, null];
  puntajes = {};

  [...CATEGORIAS_NUMEROS, ...CATEGORIAS_COMODIN].forEach(cat => {
    const cel = document.getElementById('pts-' + cat);
    if (cel) { cel.textContent = '-'; cel.className = ''; }
  });
  document.getElementById('pts-total').innerHTML = '<strong>0</strong>';

  document.getElementById('resultado').textContent = '¡Tira los dados!';
  document.getElementById('puntos-resultado').textContent = '';
  document.getElementById('puntos-resultado').className = '';
  document.querySelectorAll('.dado-wrap').forEach(w => w.classList.remove('seleccionado'));

  
  document.querySelectorAll('.btn-cat').forEach(b => b.disabled = false);

  document.getElementById('zona-inicio').style.display = 'none';
  document.getElementById('zona-juego').classList.remove('oculto');
}

function terminarPartida() {
  const faltanNumeros = CATEGORIAS_NUMEROS.filter(cat => !(cat in puntajes));
  if (faltanNumeros.length > 0) {
    mostrarPuntos('Debés anotar los 6 números antes de terminar', false);
    return;
  }
  const total = Object.values(puntajes).reduce((a, b) => a + b, 0);
  document.getElementById('pts-total').innerHTML = '<strong>' + total + '</strong>';
  partidaActiva = false;
  document.getElementById('btn-tirar').disabled = true;
  document.querySelectorAll('.btn-cat').forEach(b => b.disabled = true);
  document.querySelectorAll('.dado-wrap').forEach(w => w.style.cursor = 'default');
  mostrarPuntos('¡Partida terminada! Puntaje final: ' + total, true);
  document.getElementById('btn-terminar').textContent = 'Nueva partida';
  document.getElementById('btn-terminar').onclick = nuevaPartida;
}

function nuevaPartida() {
  document.getElementById('btn-tirar').disabled = false;
  document.querySelectorAll('.dado-wrap').forEach(w => w.style.cursor = 'pointer');
  document.getElementById('btn-terminar').textContent = 'Terminar partida';
  document.getElementById('btn-terminar').onclick = terminarPartida;
  iniciarPartida();
}
function tirar() {
  if (!partidaActiva) return;
  const btn = document.getElementById('btn-tirar');
  const dados = document.querySelectorAll('.dado');
  const res = document.getElementById('resultado');

  btn.disabled = true;
  res.textContent = '...';
  document.getElementById('puntos-resultado').textContent = '';
  document.getElementById('puntos-resultado').className = '';
  document.querySelectorAll('.dado-wrap').forEach(w => w.classList.remove('seleccionado'));

  dados.forEach((dado, i) => {
    const cara = Math.floor(Math.random() * 6);
    valores[i] = cara + 1;
    const r = rotaciones[cara];

    dado.style.removeProperty('transform');
    dado.style.setProperty('--rx', r.rx);
    dado.style.setProperty('--ry', r.ry);
    dado.classList.remove('rolling');
    void dado.offsetWidth;
    dado.classList.add('rolling');

    setTimeout(() => {
      dado.classList.remove('rolling');
      dado.style.transform = `rotateX(${r.rx}) rotateY(${r.ry})`;
    }, 650);
  });

  setTimeout(() => {
    res.textContent = 'Dados: ' + valores.join(' · ');
    btn.disabled = false;
  }, 680);
}

document.querySelectorAll('.dado-wrap').forEach(wrap => {
  wrap.addEventListener('click', () => {
    if (!partidaActiva || valores[0] === null) return;
    wrap.classList.toggle('seleccionado');
  });
});

function getDadoSeleccionado() {
  const wraps = document.querySelectorAll('.dado-wrap');
  for (let i = 0; i < wraps.length; i++) {
    if (wraps[i].classList.contains('seleccionado')) return valores[i];
  }
  return null;
}

function anotar(categoria) {
  if (!partidaActiva) return;
  if (valores[0] === null) { mostrarPuntos('¡Primero tirá los dados!', false); return; }
  if (categoria in puntajes) { mostrarPuntos('Ya anotaste esa categoría', false); return; }

  const puntos = calcularPuntos(categoria);
  if (puntos === null) return;

  puntajes[categoria] = puntos;
  const cel = document.getElementById('pts-' + categoria);
  cel.textContent = puntos;
  cel.className = puntos > 0 ? 'anotado' : 'cero';

  const total = Object.values(puntajes).reduce((a, b) => a + b, 0);
  document.getElementById('pts-total').innerHTML = '<strong>' + total + '</strong>';

  document.querySelectorAll('.btn-cat').forEach(btn => {
    if (btn.getAttribute('onclick') === "anotar('" + categoria + "')") {
      btn.disabled = true;
    }
  });

  mostrarPuntos('Anotado: ' + puntos + ' puntos en ' + nombreCategoria(categoria), puntos > 0);

  document.querySelectorAll('.dado-wrap').forEach(w => w.classList.remove('seleccionado'));
}

function calcularPuntos(categoria) {
  const todos = [...valores];

  if (categoria.startsWith('seleccion')) {
    const num = parseInt(categoria.replace('seleccion', ''));
    const dadoSel = getDadoSeleccionado();
    if (dadoSel === null) { mostrarPuntos('Seleccioná un dado con el número ' + num, false); return null; }
    if (dadoSel !== num)  { mostrarPuntos('El dado seleccionado no es un ' + num, false); return null; }
    const cantidad = todos.filter(v => v === num).length;
    return num * cantidad;
  }

  switch (categoria) {
    case 'triple': {
      const c = contarValores(todos);
      const t = Object.entries(c).find(([, n]) => n >= 3);
      return t ? parseInt(t[0]) * 3 : 0;
    }
    case 'cuadruple': {
      const c = contarValores(todos);
      const q = Object.entries(c).find(([, n]) => n >= 4);
      return q ? parseInt(q[0]) * 4 : 0;
    }
    case 'dosPlusTres': {
      const c = contarValores(todos);
      const vals = Object.values(c).sort();
      return (vals.length === 2 && vals[0] === 2 && vals[1] === 3) ? 25 : 0;
    }
    case 'escalaCorta': {
      const u = [...new Set(todos)].sort((a, b) => a - b);
      return tieneConsecutivos(u, 4) ? 30 : 0;
    }
    case 'escalaLarga': {
      const u = [...new Set(todos)].sort((a, b) => a - b);
      return tieneConsecutivos(u, 5) ? 40 : 0;
    }
    case 'yahtzee': {
      const c = contarValores(todos);
      return Object.values(c).find(n => n === 5) ? 50 : 0;
    }
    case 'suerte':
      return todos.reduce((a, b) => a + b, 0);
  }
  return 0;
}

function contarValores(arr) {
  return arr.reduce((acc, v) => { acc[v] = (acc[v] || 0) + 1; return acc; }, {});
}

function tieneConsecutivos(sorted, n) {
  let cons = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1] + 1) { cons++; if (cons >= n) return true; }
    else if (sorted[i] !== sorted[i - 1]) cons = 1;
  }
  return cons >= n;
}

function mostrarPuntos(mensaje, valido) {
  const el = document.getElementById('puntos-resultado');
  el.textContent = mensaje;
  el.className = valido ? 'valido' : 'invalido';
}

function nombreCategoria(cat) {
  const nombres = {
    seleccion1: 'Número 1', seleccion2: 'Número 2', seleccion3: 'Número 3',
    seleccion4: 'Número 4', seleccion5: 'Número 5', seleccion6: 'Número 6',
    triple: '3 iguales', cuadruple: '4 iguales', dosPlusTres: 'Full house',
    escalaCorta: 'Escalera corta', escalaLarga: 'Escalera larga',
    yahtzee: 'Yahtzee', suerte: 'Suerte'
  };
  return nombres[cat] || cat;
}
