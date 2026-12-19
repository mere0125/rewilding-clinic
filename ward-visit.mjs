window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.data?.type !== 'clinic-ward-route') return;
  const ward = document.querySelector('#stage .slide.at-14:not(.departing)');
  const frame = ward?.querySelector('.air-live');
  if (!frame || event.source !== frame.contentWindow || event.data.mode !== 'bypass') return;
  ward.dataset.airRoute = 'bypass';
});
