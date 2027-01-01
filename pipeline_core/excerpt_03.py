def tem(r, *ps): return 0.6 * any(p in r["texto"].lower() for p in ps)
