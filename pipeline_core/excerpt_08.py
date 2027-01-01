import re

def clean(w):
    w = w.lower()
    w = re.sub(r"[\"“”…]", "", w)
    w = re.sub(r"[.,:;!?]+$", "", w)
    return w
