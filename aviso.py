# Aviso dos remedios no celular.
# Le a lista (plans) e as marcacoes (days) que a pagina salvou e diz o que avisar.
# Uso: python3 -I aviso.py <pasta com os JSON> <m|t|n> [agora em ISO]
# Imprime NADA ou a mensagem, com ate 190 caracteres.
import datetime as dt
import glob
import json
import os
import re
import sys

TZ = dt.timezone(dt.timedelta(hours=-3))  # Brasilia, sem horario de verao
PER = {'m': ('manhã', '8h', 480), 't': ('tarde', '15h', 900), 'n': ('noite', '20h30', 1230)}
ORDER = ['m', 't', 'n']
NEXT = {'m': 890, 't': 1220, 'n': 1910}  # minuto do proximo aviso (1910 = 7h50 do dia seguinte)
DAY = re.compile('^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
MAX = 190


def p3(a, b, c):
    return {'m': {'d': a}, 't': {'d': b}, 'n': {'d': c}}


BASE = {'groups': [{'id': 'g0'}], 'meds': [
    {'id': 'exa', 'g': 'g0', 'name': 'Vitamina D (exemplo)', 'per': {'m': {'d': ''}}},
    {'id': 'exb', 'g': 'g0', 'name': 'Ômega 3 (exemplo)', 'per': {'m': {'d': ''}, 'n': {'d': ''}}},
]}


def ok_plan(p):
    return isinstance(p, dict) and isinstance(p.get('groups'), list) and p['groups'] and isinstance(p.get('meds'), list)


def load(folder):
    plans, days = {}, {}
    for path in glob.glob(os.path.join(folder, '**', '*.json'), recursive=True):
        try:
            with open(path, encoding='utf-8') as f:
                obj = json.load(f)
        except (OSError, ValueError):
            continue
        stem = os.path.splitext(os.path.basename(path))[0]
        parent = os.path.basename(os.path.dirname(path))
        if isinstance(obj, dict) and isinstance(obj.get('docs'), list):
            obj = obj['docs']
        for cand in obj if isinstance(obj, list) else [obj]:
            if not isinstance(cand, dict):
                continue
            data = cand['data'] if isinstance(cand.get('data'), dict) else cand
            key = next((k for k in (data.get('d'), cand.get('id'), cand.get('doc_id'), stem) if isinstance(k, str) and DAY.match(k)), None)
            if not key:
                continue
            if ok_plan(data):
                plans[key] = data
            elif parent == 'days' or any(isinstance(data.get(k), dict) for k in 'mtnx'):
                days[key] = data
    return plans, days


def add_days(key, n):
    return (dt.date.fromisoformat(key) + dt.timedelta(days=n)).isoformat()


def med_on(m, today):
    try:
        start, days = m.get('start'), m.get('days')
        if start and today < start:
            return False
        if start and days and today > add_days(start, int(days) - 1):
            return False
    except (TypeError, ValueError):
        pass
    return True


def lab(mn):
    h, m = (mn % 1440) // 60, mn % 60
    return '%dh' % h if m == 0 else '%dh%02d' % (h, m)


def message(folder, period, now):
    plans, days = load(folder)
    logical = (now - dt.timedelta(hours=4)).date()
    today = logical.isoformat()
    day04 = dt.datetime(logical.year, logical.month, logical.day, 4, 0, tzinfo=TZ)
    now_min = int((now - day04).total_seconds() // 60) + 240
    keys = sorted(k for k in plans if k <= today)
    plan = plans[keys[-1]] if keys else BASE
    groups = {g.get('id') for g in plan['groups'] if isinstance(g, dict)}
    meds = [m for m in plan['meds'] if isinstance(m, dict) and m.get('g') in groups and m.get('al') != 0]
    doc = days.get(today) or {}
    marks = {k: (doc.get(k) if isinstance(doc.get(k), dict) else {}) for k in 'mtnx'}
    name = lambda m: str(m.get('name') or 'remédio')

    def pend(p):
        out = []
        for m in meds:
            per = m.get('per') if isinstance(m.get('per'), dict) else {}
            q = per.get(p)
            if isinstance(q, dict) and not q.get('o') and med_on(m, today) and m.get('id') not in marks[p]:
                out.append(name(m))
        return out

    late, soon = [], []
    for q in ORDER[:ORDER.index(period)]:
        n = len(pend(q))
        if n:
            late.append('%s (%d)' % (PER[q][0], n))
    xs = []
    for m in meds:
        e = m.get('ev')
        try:
            step = int(e['n']) * (86400000 if e.get('u') == 'd' else 3600000)
            t0 = int(e['t0'])
            end = t0 + int(m['days']) * 86400000 if m.get('days') else None
        except (TypeError, ValueError, KeyError):
            continue
        if step < 3600000 or t0 <= 0:
            continue
        a = int(day04.timestamp() * 1000)
        j = max(0, -(-(a - t0) // step))
        while True:
            t = t0 + j * step
            mn = (t - a) // 60000 + 240
            if mn >= NEXT[period] or (end is not None and t >= end):
                break
            xs.append((mn, m.get('id'), name(m)))
            j += 1
    # a notificacao aparece na tela de bloqueio: so horarios e quantidades, nunca nomes
    for mn, mid, _ in sorted(xs, key=lambda x: x[0]):
        if mn <= now_min:
            if mn < 1680 and '%s@%d' % (mid, mn) not in marks['x'] and lab(mn) not in late:
                late.append(lab(mn))
        elif lab(mn) not in soon:
            soon.append(lab(mn))

    parts = []
    n = len(pend(period))
    if n:
        nome, hora, s = PER[period]
        head = 'Em %d min, %s (%s): ' % (s - now_min, nome, hora) if s - now_min >= 2 else 'Hora dos remédios da %s (%s): ' % (nome, hora)
        parts.append(head + ('1 remédio' if n == 1 else '%d remédios' % n))
    if late:
        parts.append('Falta marcar: ' + ', '.join(late))
    if soon:
        parts.append('Depois: ' + ', '.join(soon))
    if not parts:
        return 'NADA'
    msg = ' · '.join(parts)
    if len(msg) > MAX and soon:
        parts[-1] = 'Depois: %d horários' % len(soon)
        msg = ' · '.join(parts)
    return msg if len(msg) <= MAX else msg[:MAX - 1] + '…'


def main(argv):
    if len(argv) < 3 or argv[2] not in PER:
        print('uso: aviso.py <pasta> <m|t|n> [agora ISO]')
        return 2
    now = dt.datetime.fromisoformat(argv[3]) if len(argv) > 3 else dt.datetime.now(TZ)
    now = now.replace(tzinfo=TZ) if now.tzinfo is None else now.astimezone(TZ)
    print(message(argv[1], argv[2], now))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
