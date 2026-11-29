// Obrazac za upit: zasad priprema e-poštu (mailto:). Pravi poslužitelj dolazi u Fazi 3.
const form = document.getElementById('frm');

if (form instanceof HTMLFormElement) {
  const email = form.dataset['email'] ?? '';
  const ok = document.getElementById('ok');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const val = (k: string) => String(fd.get(k) ?? '').trim();
    const sel = form.elements.namedItem('unit');
    const unit = val('unit');
    const unitText =
      sel instanceof HTMLSelectElement && unit ? (sel.selectedOptions[0]?.text ?? unit) : 'stan u zgradi B (nisam siguran koji)';
    const lines = [
      'Poštovani,',
      '',
      `zanima me ${unitText}.`,
      val('message'),
      fd.get('viewA') ? 'Želim razgledati zgradu A.' : '',
      val('time') ? `Najlakše me je nazvati: ${val('time')}.` : '',
      '',
      val('name'),
      `Kontakt: ${val('contact')}`,
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '');
    const subject = unit ? `Upit za ${unit} – zgrada B, Biograd` : 'Upit: zgrada B, Biograd';
    const href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
    if (ok) {
      ok.hidden = false;
      ok.textContent = '';
      const t = document.createElement('p');
      t.textContent = `Upit je pripremljen. Ako se e-pošta nije otvorila, pošaljite ga na ${email}.`;
      const a = document.createElement('a');
      a.href = href;
      a.className = 'btn btn-sea';
      a.textContent = 'Otvorite e-poštu s upitom';
      ok.append(t, a);
    }
    window.location.href = href;
  });
}

export {};
