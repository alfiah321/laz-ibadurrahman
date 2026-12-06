(function () {
  var form = document.getElementById('donation-form');
  if (!form) return;

  var status = document.getElementById('donation-status');
  var whatsappNumber = '6285265531560';

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    var data = new FormData(form);
    var type = data.get('jenis');
    var amount = Number(data.get('nominal'));
    var name = String(data.get('nama') || '').trim();
    var formattedAmount = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(amount);
    var message = [
      'Assalamu’alaikum, saya ingin menunaikan ' + type + ' melalui LAZ Ibadurrahman.',
      'Nominal: ' + formattedAmount,
      name ? 'Nama: ' + name : ''
    ].filter(Boolean).join('\n');

    status.textContent = 'Membuka WhatsApp untuk konfirmasi…';
    window.open('https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  });
})();
