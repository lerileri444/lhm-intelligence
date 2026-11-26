# Modelo 3D — LHM (guindaste portuário)

Arquivo principal: **`modelo-lhm.glb`**

Modelo procedural em estilo *low-poly hard-surface* inspirado no guindaste Liebherr LHM da imagem de referência:
chassi móvel com 8 rodas e estabilizadores, superestrutura laranja, mastro vertical, braço em treliça, cabos e garra bivalva.

## Arquivos

| Arquivo | Descrição |
| --- | --- |
| `modelo-lhm.glb` | Modelo 3D para Blender, Three.js, Unity, Godot, Windows 3D Viewer etc. |
| `viewer.html` | Visualizador web com órbita, zoom e iluminação. |
| `preview-lhm.png` | Render de conferência (isométrico). |
| `scripts/build_crane_glb.py` | Script que gera o `.glb` do zero. |
| `scripts/render_glb_preview.py` | Script que renderiza o preview em PNG. |

## Abrir o visualizador

O `viewer.html` usa módulos ES e busca o GLB por HTTP, então precisa de um servidor local:

```powershell
cd "C:\Users\1\Downloads\LHM"
python -m http.server 8080
```

Depois abra <http://localhost:8080/viewer.html>.

## Regenerar o modelo

```powershell
python -m pip install trimesh numpy
python scripts/build_crane_glb.py
```

Dimensões aproximadas do modelo: **17,2 m × 8,35 m × 22,9 m** (escala arbitrária, 1 unidade = 1 m).
Cores: laranja Liebherr, grafite, aço claro, preto e branco.
