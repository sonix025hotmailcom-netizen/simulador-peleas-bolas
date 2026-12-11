# Rutas de las pruebas, relativas al repo (no dependen de la compu).
import os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')          # capturas y videos de prueba (ignorado por git)
FIX = os.path.join(HERE, 'fixtures')     # imágenes de ejemplo para probar subir caras/armas
os.makedirs(OUT, exist_ok=True)
