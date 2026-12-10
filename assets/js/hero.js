(function () {
  var canvas = document.getElementById('net');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, nodes = [], raf = null;
  var pointer = { x: -9999, y: -9999, active: false };

  function size() {
    var r = canvas.parentElement.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  function build() {
    var density = W * H > 700000 ? 15000 : 22000;
    var count = Math.round(Math.min(64, Math.max(20, (W * H) / density)));
    nodes = [];
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.16,
        vy: (Math.random() - 0.5) * 0.16,
        r: Math.random() * 1.5 + 0.7,
        hub: Math.random() < 0.16
      });
    }
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    var max = Math.min(168, Math.max(96, W * 0.16));
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      a.x += a.vx; a.y += a.vy;
      if (a.x < -20) a.x = W + 20; if (a.x > W + 20) a.x = -20;
      if (a.y < -20) a.y = H + 20; if (a.y > H + 20) a.y = -20;
      for (var j = i + 1; j < nodes.length; j++) {
        var b = nodes[j];
        var dx = a.x - b.x, dy = a.y - b.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < max) {
          var t = 1 - d / max;
          var near = pointer.active ? Math.max(0, 1 - Math.hypot(a.x - pointer.x, a.y - pointer.y) / 260) : 0;
          ctx.strokeStyle = 'rgba(27,77,255,' + (t * 0.16 + near * t * 0.5).toFixed(3) + ')';
          ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (var k = 0; k < nodes.length; k++) {
      var n = nodes[k];
      ctx.beginPath();
      ctx.fillStyle = n.hub ? 'rgba(27,77,255,.85)' : 'rgba(10,11,13,.32)';
      ctx.arc(n.x, n.y, n.hub ? n.r + 0.9 : n.r, 0, Math.PI * 2);
      ctx.fill();
      if (n.hub) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(27,77,255,.18)';
        ctx.lineWidth = 1;
        ctx.arc(n.x, n.y, n.r + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (!reduce) raf = requestAnimationFrame(frame);
  }

  window.addEventListener('resize', function () {
    clearTimeout(canvas._t);
    canvas._t = setTimeout(function () { size(); if (reduce) frame(); }, 160);
  });
  var host = canvas.parentElement.parentElement;
  host.addEventListener('mousemove', function (e) {
    var r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.active = true;
  });
  host.addEventListener('mouseleave', function () { pointer.active = false; });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = null; }
    else if (!reduce && !raf) frame();
  });

  size();
  frame();
})();
