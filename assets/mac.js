/* Opaka only runs on a Mac. On a phone or tablet the download buttons become "Send this to my Mac":
   they open the share sheet (AirDrop, Messages, Mail) with the download page's link, which starts the
   download when it's opened on the Mac. Nothing is stored and nothing is sent by this script. */
(function () {
  var n = navigator;
  if (!(/iPhone|iPod|iPad|Android/i.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1))) return;
  var LABEL = 'Send this to my Mac';
  function link(a) {
    var src = new URL(a.href, location.href).searchParams.get('src') || 'site';
    return location.origin + '/go/download/?src=' + encodeURIComponent(('phone-' + src.replace(/^(phone-)+/, '')).slice(0, 60));
  }
  document.querySelectorAll('a.btn[href*="/go/download/"]').forEach(function (a) {
    a.textContent = LABEL;
    a.addEventListener('click', function (e) {
      var here = /^\/go\/download\//.test(location.pathname);
      if (!n.share) { if (here) e.preventDefault(); return; } // no share sheet: the download page has a Copy button
      e.preventDefault();
      n.share({ title: 'Opaka for Mac', url: link(a) }).catch(function (err) {
        if (err && err.name !== 'AbortError' && !here) location.href = a.href;
      });
    });
  });
  var copy = document.getElementById('copyLink');
  if (copy) copy.addEventListener('click', function () {
    var url = link({ href: location.href });
    var done = function () { copy.textContent = 'Link copied'; setTimeout(function () { copy.textContent = 'Copy the link'; }, 2500); };
    var manual = function () { copy.textContent = 'opaka.app/go/download'; };
    if (n.clipboard && n.clipboard.writeText) n.clipboard.writeText(url).then(done, manual); else manual();
  });
})();
