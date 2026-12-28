'use strict';
(() => {
  // Cue times follow the filmed roll. Each observation is a discrete event.
  const figure = document.querySelector('.perception-film');
  if (!figure) return;
  const film = figure.querySelector('video');
  const steps = [...figure.querySelectorAll('[data-cue]')];
  function update() {
    let now = steps[0];
    for (const node of steps) {
      if (+node.dataset.cue <= film.currentTime) now = node;
    }
    for (const node of steps) node.classList.toggle('current', node === now);
  }
  for (const name of ['timeupdate','seeked','seeking','playing','ended']) film.addEventListener(name, update);
  update();
})();
