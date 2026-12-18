"""Telugu script -> casual Tanglish in English letters (how Telugu creators type captions).
English words already in Latin letters pass through unchanged."""
import re
V = {'అ':'a','ఆ':'aa','ఇ':'i','ఈ':'ee','ఉ':'u','ఊ':'oo','ఋ':'ru','ఎ':'e','ఏ':'e','ఐ':'ai','ఒ':'o','ఓ':'o','ఔ':'au'}
S = {'ా':'aa','ి':'i','ీ':'ee','ు':'u','ూ':'oo','ృ':'ru','ె':'e','ే':'e','ై':'ai','ొ':'o','ో':'o','ౌ':'au'}
C = {'క':'k','ఖ':'kh','గ':'g','ఘ':'gh','ఙ':'n','చ':'ch','ఛ':'chh','జ':'j','ఝ':'jh','ఞ':'n','ట':'t','ఠ':'th','డ':'d','ఢ':'dh','ణ':'n',
     'త':'th','థ':'th','ద':'d','ధ':'dh','న':'n','ప':'p','ఫ':'ph','బ':'b','భ':'bh','మ':'m','య':'y','ర':'r','ఱ':'r','ల':'l','వ':'v',
     'శ':'sh','ష':'sh','స':'s','హ':'h','ళ':'l'}
VIR, ANU = '్', 'ం'
def word(w):
    out, i, n = [], 0, len(w)
    while i < n:
        ch = w[i]
        if ch in C:
            out.append(C[ch]); nx = w[i+1] if i+1 < n else ''
            if nx == VIR: i += 2; continue
            if nx in S: out.append(S[nx]); i += 2; continue
            out.append('a'); i += 1; continue
        if ch in V: out.append(V[ch])
        elif ch == ANU:
            nx = w[i+1] if i+1 < n else ''
            out.append('m' if (not nx or nx in 'పబభమఫ' or not ('\u0c00' <= nx <= '\u0c7f')) else 'n')
        elif ch == 'ః': out.append('h')
        elif ch in '\u200c\u200d': pass
        else: out.append(ch)
        i += 1
    s = ''.join(out)
    # final long vowels read shorter in casual typing: pothaayaa -> pothaaya
    if re.search('[\u0c00-\u0c7f]', w) and len(s) > 2:
        s = re.sub(r'aa(m?)(?=[^a-z]*$)', r'a\1', s)
        if len(s) > 3:
            s = re.sub(r'ee(?=[^a-z]*$)', 'i', s)
            s = re.sub(r'oo(?=[^a-z]*$)', 'u', s)
    return s.replace('chch', 'ch').replace('thth', 'th').replace('ddh', 'dd')
def roman(text):
    return re.sub(r'[\u0c00-\u0c7f\u200c\u200d]+', lambda m: word(m.group(0)), text)
if __name__ == '__main__':
    for t in ['AI వల్ల మన jobs పోతాయా? నిజం ఏంటో చూద్దాం.', 'మీ friend కి ఈ reel పంపండి, AI30 అని comment చేయండి!',
              'ఈ మూడు prompts తో రోజుకు రెండు గంటలు save చేయొచ్చు!', 'NotebookLM మీ notes ని podcast గా మారుస్తుంది.']:
        print(roman(t))
