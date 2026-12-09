/* enhance.js — dimuat dengan defer, aman dipasang di akhir <body> */
(function(){
  'use strict';
  // Lazy-load gambar yang belum diatur
  document.querySelectorAll('img:not([loading])').forEach(function(i){i.loading='lazy';i.decoding='async';});
  // Link eksternal: buka aman di tab baru
  document.querySelectorAll('a[href^="http"]').forEach(function(a){
    if(a.host!==location.host){a.target='_blank';a.rel='noopener noreferrer';}
  });
  // Animasi muncul saat scroll (elemen dengan class "reveal")
  var els=document.querySelectorAll('.reveal');
  if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('is-visible');});return;}
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-visible');io.unobserve(e.target);}});
  },{threshold:.12});
  els.forEach(function(e){io.observe(e);});
})();
