/**
 * Hendrick CV Builder — PDF Export
 * Uses window.print() with css/print.css. Produces vector, ATS-readable PDFs.
 */

(function () {
  'use strict';

  function download() {
    document.body.classList.add('printing');

    // Register cleanup BEFORE printing — window.print() is synchronous in most
    // browsers, so 'afterprint' fires during the print() call and would be
    // missed if the listener were attached afterwards.
    let cleaned = false;
    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove('printing');
      window.removeEventListener('afterprint', cleanup);
    }
    window.addEventListener('afterprint', cleanup);

    setTimeout(() => {
      try {
        window.print();
      } finally {
        // Fallback for browsers where afterprint doesn't fire.
        setTimeout(cleanup, 1500);
      }
    }, 80);
  }

  window.HendrickPDF = { download };
})();
