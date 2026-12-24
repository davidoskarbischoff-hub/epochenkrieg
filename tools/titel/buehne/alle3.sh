cd "${BUEHNE:-.}"; . ./ek.sh
eins(){ pkill -9 -f "d.js 7001"; sleep 2; up '{"w":1920,"h":1080}'; ev "window.__noPost=true;await EKMODELS.loadAll();return 1"; sh_ tmp "return 1"; bash sz.sh "$@"; }
for a in ${1:-A B C}; do case $a in A) eins sA.js sA coast;; B) eins sB.js sB coast summer 11 10;; C) eins sC.js sC land autumn 11 14;; esac; done; echo ALLE
