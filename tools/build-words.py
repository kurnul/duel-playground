"""Expands the en_US hunspell dictionary into tools/words.txt (lowercase, 3-12 letters, no names, no words the
dictionary marks as offensive). Run once: python3 tools/build-words.py /usr/share/hunspell/en_US"""
import re, sys
base = sys.argv[1]
rules = {}
for line in open(base + '.aff', encoding='utf-8'):
    p = line.split()
    if len(p) >= 5 and p[0] in ('PFX', 'SFX'):
        strip, add, cond = p[2], p[3].split('/')[0], p[4]
        strip = '' if strip == '0' else strip
        add = '' if add == '0' else add
        rx = re.compile(('^' + cond) if p[0] == 'PFX' else (cond + '$'))
        rules.setdefault(p[1], (p[0], []))[1].append((strip, add, rx))
out = set()
for line in list(open(base + '.dic', encoding='utf-8'))[1:]:
    w, _, fl = line.strip().partition('/')
    fl = fl.split()[0] if fl else ''
    if not re.fullmatch(r'[a-z]+', w) or '!' in fl: continue
    suff = [w]
    for f in fl:
        if f in rules and rules[f][0] == 'SFX':
            for s, a, rx in rules[f][1]:
                if rx.search(w) and w.endswith(s): suff.append(w[:len(w) - len(s)] + a)
    allw = list(suff)
    for f in fl:
        if f in rules and rules[f][0] == 'PFX':
            for s, a, rx in rules[f][1]:
                allw += [a + x[len(s):] for x in suff]
    out |= {x for x in allw if re.fullmatch(r'[a-z]{3,12}', x)}
# drop abbreviations with no vowel
out = {w for w in out if re.search('[aeiouy]', w)}
open('tools/words.txt', 'w').write('\n'.join(sorted(out)) + '\n')
print(len(out))
