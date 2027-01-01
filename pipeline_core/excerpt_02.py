import re

def limpa(t):
    return re.sub(r"[.,:;!?]+$", "", re.sub(r"[\"“”…]", "", t))
