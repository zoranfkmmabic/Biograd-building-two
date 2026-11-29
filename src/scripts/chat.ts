// Chat "Pitajte nas": odgovori iz FAQ-a (podaci su serijalizirani pri izgradnji), bez vanjskih poziva.
interface ChatData {
  faq: { q: string; k: string[]; a: string }[];
  contact: { phone: string; email: string; whatsapp: string };
}

const btn = document.getElementById('chatbtn');
const box = document.getElementById('chat');
const log = document.getElementById('chatlog');
const sug = document.getElementById('chatsug');
const form = document.getElementById('chatin');
const input = document.getElementById('chatq');
const dataEl = document.getElementById('chat-data');

if (btn && box && log && sug && form instanceof HTMLFormElement && input instanceof HTMLInputElement && dataEl) {
  const data = JSON.parse(dataEl.textContent ?? '{}') as ChatData;

  // mala slova, bez dijakritika (č ć š ž đ -> c c s z d)
  const fold = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const norm = (t: string) => ` ${fold(t)} `;
  const keys = data.faq.map((f) => f.k.map(fold));

  const say = (text: string, who: 'bot' | 'me') => {
    const d = document.createElement('div');
    d.className = `msg ${who}`;
    d.textContent = text;
    log.append(d);
    log.scrollTop = log.scrollHeight;
    return d;
  };

  function fallback(question: string) {
    const d = say('Hvala na pitanju! Na to ćemo vam odgovoriti osobno. ', 'bot');
    const { phone, email, whatsapp } = data.contact;
    const link = (href: string, text: string) => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = text;
      return a;
    };
    const wa = link(`https://wa.me/${whatsapp}`, 'WhatsApp');
    wa.target = '_blank';
    wa.rel = 'noopener';
    d.append(
      'Nazovite ',
      link(`tel:${phone.replaceAll(' ', '')}`, phone),
      ', pišite na ',
      link(`mailto:${email}?subject=${encodeURIComponent('Pitanje: zgrada B')}&body=${encodeURIComponent(question)}`, email),
      ' ili nam se javite na ',
      wa,
      '.',
    );
  }

  function reply(question: string) {
    const t = norm(question);
    let best = -1;
    let score = 0;
    keys.forEach((ks, i) => {
      const sc = ks.reduce((n, k) => n + (t.includes(k) ? k.trim().length : 0), 0);
      if (sc > score) {
        score = sc;
        best = i;
      }
    });
    setTimeout(() => {
      const hit = data.faq[best];
      if (hit) say(hit.a, 'bot');
      else fallback(question);
    }, 300);
  }

  let greeted = false;
  const open = (v: boolean) => {
    (box as HTMLElement).hidden = !v;
    btn.setAttribute('aria-expanded', String(v));
    if (v) {
      if (!greeted) {
        greeted = true;
        say('Pozdrav! Pitajte me o stanovima u zgradi B: cijeni, opremi, lokaciji ili razgledavanju.', 'bot');
      }
      input.focus();
    }
  };
  btn.addEventListener("click", () => open((box as HTMLElement).hidden !== false));
  document.getElementById('chatx')?.addEventListener('click', () => {
    open(false);
    btn.focus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (box as HTMLElement).hidden === false) {
      open(false);
      btn.focus();
    }
  });

  data.faq.slice(0, 8).forEach((f) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = f.q;
    b.addEventListener('click', () => {
      say(f.q, 'me');
      reply(f.q);
    });
    sug.append(b);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) return;
    say(v, 'me');
    input.value = '';
    reply(v);
  });
}

export {};
