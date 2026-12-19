(function () {
  var typeSelect = document.getElementById('zakat-type');
  var fieldsContainer = document.getElementById('calculator-fields');
  var calculateButton = document.getElementById('calculate-zakat');
  var sendButton = document.getElementById('send-calculation');
  var resultBox = document.getElementById('calculation-result');
  var status = document.getElementById('donation-status');
  var qrisAmount = document.getElementById('qris-demo-amount');
  var qrisAccountCopy = document.getElementById('qris-demo-copy');
  if (qrisAccountCopy) {
    qrisAccountCopy.addEventListener('click', function () {
      var accountNumber = document.getElementById('qris-demo-account').textContent;
      var button = this;
      function copied() {
        button.querySelector('span').textContent = 'Nomor tersalin';
        window.setTimeout(function () { button.querySelector('span').textContent = 'Salin nomor rekening'; }, 1600);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(accountNumber).then(copied).catch(function () {});
      } else {
        var temporary = document.createElement('textarea');
        temporary.value = accountNumber;
        temporary.setAttribute('readonly', '');
        temporary.style.position = 'fixed';
        temporary.style.opacity = '0';
        document.body.appendChild(temporary);
        temporary.select();
        if (document.execCommand('copy')) copied();
        document.body.removeChild(temporary);
      }
    });
  }
  if (!typeSelect || !fieldsContainer || !calculateButton || !resultBox || !sendButton) return;

  var whatsappNumber = '6285265531560';
  var latestSummary = '';
  var currency = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  });
  var number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

  var definitions = {
    penghasilan: [
      { id: 'salary', label: 'Gaji bersih per bulan', hint: 'Masukkan pendapatan rutin yang halal.', value: '' },
      { id: 'otherIncome', label: 'Penghasilan lain per bulan', hint: 'Honorarium, bonus rutin, atau pendapatan pekerjaan lainnya; isi 0 bila tidak ada.', value: '0' },
      { id: 'monthlyNisab', label: 'Nisab bulanan BAZNAS (2026)', hint: 'Nilai awal Rp7.640.144; dapat diperbarui mengikuti SK BAZNAS terbaru.', value: '7640144' }
    ],
    jasa: [
      { id: 'annualService', label: 'Pendapatan jasa setahun', hint: 'Total pendapatan jasa sebelum pajak dalam satu tahun.', value: '', min: '1' },
      { id: 'annualNisab', label: 'Nisab tahunan BAZNAS (2026)', hint: 'Nilai awal Rp91.681.728; dapat diperbarui mengikuti SK BAZNAS terbaru.', value: '91681728' }
    ],
    perdagangan: [
      { id: 'cashAssets', label: 'Kas dan aset lancar usaha', hint: 'Nilai aset usaha yang berputar pada tanggal haul; isi 0 bila tidak ada.', value: '0' },
      { id: 'inventory', label: 'Nilai persediaan barang dagang', hint: 'Gunakan nilai barang yang memang disiapkan untuk dijual.', value: '0' },
      { id: 'receivables', label: 'Piutang yang diperkirakan tertagih', hint: 'Masukkan piutang lancar yang realistis akan diterima; isi 0 bila tidak ada.', value: '0' },
      { id: 'shortDebt', label: 'Kewajiban jatuh tempo', hint: 'Utang usaha jangka pendek yang harus dibayar; isi 0 bila tidak ada.', value: '0' },
      { id: 'goldPriceTrade', label: 'Harga emas per gram (rupiah)', hint: 'Dipakai untuk menghitung nisab setara 85 gram emas.', value: '', min: '1' },
      { id: 'tradeHaul', label: 'Harta perdagangan telah dimiliki selama satu haul (1 tahun Hijriah)', type: 'checkbox', checked: false }
    ],
    emas: [
      { id: 'goldGrams', label: 'Berat emas yang memenuhi ketentuan zakat (gram)', hint: 'Nisab emas: 85 gram dan telah mencapai haul.', value: '', step: '0.01' },
      { id: 'goldPrice', label: 'Harga emas per gram (rupiah)', hint: 'Gunakan harga yang berlaku saat menghitung.', value: '', min: '1' },
      { id: 'goldHaul', label: 'Emas telah dimiliki selama satu haul (1 tahun Hijriah)', type: 'checkbox', checked: false }
    ],
    fitrah: [
      { id: 'people', label: 'Jumlah jiwa yang dibayarkan', hint: 'Zakat fitrah untuk setiap jiwa yang wajib ditanggung.', value: '1', min: '1', step: '1' },
      { id: 'ricePrice', label: 'Harga beras atau makanan pokok per kilogram', hint: 'Nilai uang mengikuti harga makanan pokok setempat.', value: '', min: '1' }
    ],
    infak: [
      { id: 'infakAmount', label: 'Nominal infak (rupiah)', hint: 'Infak adalah pemberian sukarela; tidak ada nisab atau persentase wajib.', value: '', min: '1' },
      { id: 'infakProgram', label: 'Niatkan untuk program', type: 'select', options: [
        ['sosial', 'Sosial dan kemanusiaan'],
        ['pendidikan', 'Pendidikan'],
        ['kesehatan', 'Kesehatan'],
        ['dakwah', 'Dakwah'],
        ['ekonomi', 'Pemberdayaan ekonomi'],
        ['umum', 'Program kebaikan umum']
      ] }
    ],
    sedekah: [
      { id: 'sedekahAmount', label: 'Nominal sedekah (rupiah)', hint: 'Sedekah bersifat sukarela dan dapat disalurkan sesuai niat kebaikan.', value: '', min: '1' }
    ]
  };

  function fieldMarkup(field) {
    var label = field.label.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (field.type === 'checkbox') {
      return '<label class="donation-field donation-field--check"><input id="' + field.id + '" type="checkbox"><span>' + label + '</span></label>';
    }
    if (field.type === 'select') {
      return '<label class="donation-field" for="' + field.id + '"><span>' + label + '</span><select id="' + field.id + '">' + field.options.map(function (option) {
        return '<option value="' + option[0] + '">' + option[1] + '</option>';
      }).join('') + '</select></label>';
    }
    var hint = field.hint ? '<small>' + field.hint + '</small>' : '';
    return '<label class="donation-field" for="' + field.id + '"><span>' + label + '</span><input id="' + field.id + '" type="number" min="' + (field.min || '0') + '" step="' + (field.step || '1') + '" inputmode="decimal" value="' + (field.value || '') + '" required>' + hint + '</label>';
  }

  function renderFields() {
    fieldsContainer.innerHTML = definitions[typeSelect.value].map(fieldMarkup).join('');
    updatePaymentAccount(typeSelect.value);
    resultBox.hidden = true;
    sendButton.hidden = true;
    status.textContent = '';
    latestSummary = '';
    if (qrisAmount) qrisAmount.textContent = 'Nominal akan tampil setelah perhitungan.';
  }

  function updatePaymentAccount(type) {
    var accountNumber = document.getElementById('qris-demo-account');
    var bankName = document.getElementById('qris-demo-bank');
    var title = document.getElementById('qris-demo-title');
    var image = document.getElementById('qris-demo-image');
    if (!accountNumber || !bankName || !title || !image) return;
    var infak = type === 'infak';
    var sedekah = type === 'sedekah';
    accountNumber.textContent = infak || sedekah ? '7099887798' : '7099887782';
    bankName.textContent = 'BSI';
    title.textContent = infak ? 'Transfer Rekening Infak BSI' : sedekah ? 'Transfer Rekening Sedekah BSI' : 'Transfer Rekening Zakat BSI';
    image.src = 'assets/qris-demo-' + (infak ? 'infak' : sedekah ? 'sedekah' : 'zakat') + '-laz-ibadurrahman.png?v=20261219';
  }

  function value(id) {
    var input = document.getElementById(id);
    return input ? Number(input.value || 0) : 0;
  }

  function checked(id) {
    var input = document.getElementById(id);
    return Boolean(input && input.checked);
  }

  function result(title, lines, amount, isDue, summary) {
    resultBox.innerHTML = '<h3>' + title + '</h3>' + lines.map(function (line) {
      return '<p>' + line + '</p>';
    }).join('') + '<p class="calculation-total">' + (amount >= 0 ? currency.format(amount) : 'Periksa kembali input') + '</p>';
    resultBox.hidden = false;
    sendButton.hidden = false;
    status.textContent = isDue ? 'Estimasi kewajiban berhasil dihitung.' : 'Hasil perhitungan ditampilkan.';
    if (qrisAmount) qrisAmount.textContent = 'Nominal simulasi: ' + (amount >= 0 ? currency.format(amount) : 'periksa kembali input');
    latestSummary = summary;
  }

  function calculate() {
    var type = typeSelect.value;
    var invalid = fieldsContainer.querySelector('input[required]:invalid');
    if (invalid) {
      invalid.reportValidity();
      return;
    }

    if (type === 'penghasilan') {
      var monthlyIncome = value('salary') + value('otherIncome');
      var monthlyNisab = value('monthlyNisab');
      var incomeDue = monthlyIncome >= monthlyNisab ? monthlyIncome * 0.025 : 0;
      var incomeLines = [
        'Total penghasilan: ' + currency.format(monthlyIncome) + ' per bulan.',
        'Nisab bulanan: ' + currency.format(monthlyNisab) + '.',
        incomeDue ? 'Rumus: total penghasilan × 2,5%.' : 'Penghasilan belum mencapai nisab bulanan; kalkulator tidak menetapkan zakat penghasilan wajib.'
      ];
      result(incomeDue ? 'Zakat penghasilan terhitung' : 'Belum mencapai nisab', incomeLines, incomeDue, incomeDue > 0,
        'Zakat penghasilan\nTotal penghasilan: ' + currency.format(monthlyIncome) + '/bulan\nNisab: ' + currency.format(monthlyNisab) + '/bulan\nEstimasi zakat: ' + currency.format(incomeDue));
      return;
    }

    if (type === 'jasa') {
      var serviceIncome = value('annualService');
      var serviceNisab = value('annualNisab');
      var serviceDue = serviceIncome >= serviceNisab ? serviceIncome * 0.025 : 0;
      result(serviceDue ? 'Zakat jasa terhitung' : 'Belum mencapai nisab', [
        'Pendapatan jasa setahun: ' + currency.format(serviceIncome) + '.',
        'Nisab tahunan: ' + currency.format(serviceNisab) + '.',
        serviceDue ? 'Rumus: pendapatan jasa × 2,5%.' : 'Pendapatan belum mencapai nisab tahunan.'
      ], serviceDue, serviceDue > 0,
        'Zakat jasa\nPendapatan setahun: ' + currency.format(serviceIncome) + '\nNisab tahunan: ' + currency.format(serviceNisab) + '\nEstimasi zakat: ' + currency.format(serviceDue));
      return;
    }

    if (type === 'perdagangan') {
      var tradeGross = value('cashAssets') + value('inventory') + value('receivables');
      var tradeNet = Math.max(0, tradeGross - value('shortDebt'));
      var tradeNisab = 85 * value('goldPriceTrade');
      var tradeDue = checked('tradeHaul') && tradeNisab > 0 && tradeNet >= tradeNisab ? tradeNet * 0.025 : 0;
      var tradeReason = !checked('tradeHaul') ? 'Haul satu tahun Hijriah belum ditandai terpenuhi.' : tradeNisab <= 0 ? 'Masukkan harga emas per gram untuk menghitung nisab.' : tradeNet < tradeNisab ? 'Aset bersih belum mencapai nisab.' : 'Rumus: aset lancar bersih × 2,5%.';
      result(tradeDue ? 'Zakat perdagangan terhitung' : 'Zakat belum terhitung wajib', [
        'Aset lancar: ' + currency.format(tradeGross) + '; dikurangi kewajiban jatuh tempo ' + currency.format(value('shortDebt')) + '.',
        'Aset bersih: ' + currency.format(tradeNet) + '.',
        'Nisab 85 gram emas: ' + currency.format(tradeNisab) + '.',
        tradeReason
      ], tradeDue, tradeDue > 0,
        'Zakat perdagangan\nAset bersih: ' + currency.format(tradeNet) + '\nNisab: ' + currency.format(tradeNisab) + '\nEstimasi zakat: ' + currency.format(tradeDue));
      return;
    }

    if (type === 'emas') {
      var grams = value('goldGrams');
      var goldValue = grams * value('goldPrice');
      var goldDue = checked('goldHaul') && grams >= 85 ? goldValue * 0.025 : 0;
      var goldReason = !checked('goldHaul') ? 'Haul satu tahun Hijriah belum ditandai terpenuhi.' : grams < 85 ? 'Jumlah emas belum mencapai nisab 85 gram.' : 'Rumus: nilai emas yang dizakati × 2,5%.';
      result(goldDue ? 'Zakat emas terhitung' : 'Zakat belum terhitung wajib', [
        'Jumlah emas: ' + number.format(grams) + ' gram; nilai: ' + currency.format(goldValue) + '.',
        'Nisab: 85 gram emas.',
        goldReason
      ], goldDue, goldDue > 0,
        'Zakat emas\nJumlah: ' + number.format(grams) + ' gram\nNilai emas: ' + currency.format(goldValue) + '\nEstimasi zakat: ' + currency.format(goldDue));
      return;
    }

    if (type === 'fitrah') {
      var people = value('people');
      var riceKg = people * 2.5;
      var fitrahDue = riceKg * value('ricePrice');
      result('Zakat fitrah', [
        'Besaran makanan pokok: 2,5 kg per jiwa.',
        'Jumlah jiwa: ' + number.format(people) + ' · total: ' + number.format(riceKg) + ' kg.',
        'Setara uang menurut harga makanan pokok yang dimasukkan.'
      ], fitrahDue, fitrahDue > 0,
        'Zakat fitrah\nJumlah jiwa: ' + number.format(people) + '\nBeras/makanan pokok: ' + number.format(riceKg) + ' kg\nEstimasi uang: ' + currency.format(fitrahDue));
      return;
    }

    if (type === 'infak') {
      var infakAmount = value('infakAmount');
      var programSelect = document.getElementById('infakProgram');
      var programName = programSelect.options[programSelect.selectedIndex].text;
      updatePaymentAccount('infak');
      result('Rencana infak sukarela', [
        'Infak tidak memakai nisab atau tarif wajib.',
        'Program pilihan: ' + programName + '.',
        'Nominal ditentukan oleh pemberi sesuai kemampuan.'
      ], infakAmount, false,
        'Infak sukarela\nProgram: ' + programName + '\nNominal: ' + currency.format(infakAmount));
      return;
    }

    if (type === 'sedekah') {
      var sedekahAmount = value('sedekahAmount');
      updatePaymentAccount('sedekah');
      result('Rencana sedekah sukarela', [
        'Sedekah bersifat sukarela.',
        'Nominal ditentukan oleh pemberi sesuai kemampuan.'
      ], sedekahAmount, false,
        'Sedekah sukarela\nNominal: ' + currency.format(sedekahAmount));
      return;
    }
  }

  typeSelect.addEventListener('change', renderFields);
  calculateButton.addEventListener('click', calculate);
  sendButton.addEventListener('click', function () {
    if (!latestSummary) return;
    var message = 'Assalamu’alaikum, saya ingin konfirmasi penunaian melalui LAZ Ibadurrahman.\n\n' + latestSummary;
    window.open('https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  });

  renderFields();
})();
