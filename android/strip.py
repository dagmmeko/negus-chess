import re, sys
p = sys.argv[1]; h = open(p, encoding='utf-8').read()
h = re.sub(r'<script>\s*window\.va\b.*?</script>\s*', '', h, flags=re.S); h = re.sub(r'<script defer src="/_vercel/[^>]*></script>\s*', '', h)
assert '_vercel' not in h and 'http' not in re.sub(r'http://www\.w3\.org|<meta (?:property|name)[^>]*>', '', h), 'the page must load nothing from outside the app'
open(p, 'w', encoding='utf-8').write(h)
