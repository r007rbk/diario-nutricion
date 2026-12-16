#!/usr/bin/env python3
"""
Genera mercadona.js: para cada ingrediente de recipes.js, productos de Mercadona
con foto, precio y lista de ingredientes (la app los revisa con la lista de la nutricionista).

Uso:  python3 -I tools/mercadona.py [carpeta_cache]
Precios de la tienda online (almacén por defecto); son aproximados y cambian: vuelve a
ejecutarlo de vez en cuando.
"""
import json, os, re, sys, time, unicodedata, urllib.request, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.mercadona-cache')
WH = 'vlc1'
API = 'https://tienda.mercadona.es/api'
MAX_CANDIDATES = 5


def norm(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'\s+', ' ', s).strip()


def get(path, cache_name, max_age_h=20):
    os.makedirs(CACHE, exist_ok=True)
    f = os.path.join(CACHE, cache_name)
    if os.path.exists(f) and time.time() - os.path.getmtime(f) < max_age_h * 3600:
        with open(f, encoding='utf-8') as fh:
            return json.load(fh)
    req = urllib.request.Request(f'{API}{path}?lang=es&wh={WH}', headers={'User-Agent': 'diario-nutricion/1.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    with open(f, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False)
    time.sleep(0.4)
    return data


# Ingrediente de las recetas → (debe coincidir, no debe coincidir) sobre el nombre del producto
# (sin acentos, minúsculas) y, opcional, palabra de la categoría.
MAP = {
    'Garbanzos cocidos (bote)': (r'^garbanzos? cocidos?', r'espinaca|chorizo|callos|ecologic'),
    'Atún al natural (lata)': (r'^atun claro al natural|^atun al natural', r'pack 6|ensalada'),
    'Tomate': (r'^tomate (pera|ensalada|rama|canario)|^tomates? (pera|ensalada|rama)', r'cherry|triturado|frito|seco|untable'),
    'Pepino': (r'^pepino$|^pepino ', r'encurtid|vinagre'),
    'Pimiento verde': (r'^pimiento verde', r'asado'),
    'Pan integral': (r'pan .*integral|integral .*pan|^pan de molde .*integral', r'tostad|rallado|pita|sin gluten|hamburguesa|perrito|picos|maiz'),
    'Aceite de oliva virgen extra': (r'^aceite de oliva virgen extra', r'spray|arbequina|ecologic'),
    'Vinagre': (r'^vinagre de (vino|manzana|jerez)', r'balsamico|crema'),
    'Lentejas cocidas (bote)': (r'^lentejas? cocidas?', r'chorizo|verduras|estofad|ecologic'),
    'Vasito de arroz integral': (r'arroz integral', r'tortitas|galleta|sin gluten|harina'),
    'Verdura micro 3 vegetales': (r'3 vegetales|tres vegetales|verdura.*microondas|menestra', r'patata|salteado|arroz'),
    'Tomates cherry': (r'^tomates? cherry', r'pera|seco|confitad'),
    'Comino': (r'^comino', r''),
    'Pimiento rojo asado (bote)': (r'^pimientos? (rojos? )?asados?|^pimientos? del piquillo', r'congel|verde|rellen'),
    'Patata cocida envasada': (r'patatas? cocidas?|patata.*vapor', r'gratin|salsa|ensaladilla'),
    'Sardinillas en aceite de oliva (lata)': (r'^sardinillas?.*oliva|^sardinas?.*aceite de oliva', r'picant|tomate'),
    'Cebolleta': (r'^cebollas? dulces?', r'', 'No hay cebolleta en la web: cebolla dulce'),
    'Patata': (r'^patatas?( para| lavada| malla| guarnicion|$| nueva| especial)', r'congel|fritas|gajo|chips|lamina|prefrita|cocida|baby|ensaladilla|panadera|cuadrad'),
    'Boquerones limpios': (r'^boquer', r'vinagre|frito|rebozad|anchoa'),
    'Ajo': (r'^ajos?( morado| blanco| seco|$| malla| granel)', r'pimienta|perejil|negro|tierno|picado|pelado|granulado|polvo|deshidratado'),
    'Perejil': (r'^perejil', r''),
    'Crema de verduras (brik)': (r'^crema de verduras', r'polvo|sobre'),
    'Huevos': (r'^huevos? (frescos?|camperos?|l|m|xl|grandes?|medianos?)', r'codorniz|cocid|codorn|liquid|chocolate|clara'),
    'Pimiento rojo': (r'^pimiento rojo', r'asado|piquillo|tiras|picado|bote'),
    'Pechuga de pollo en filetes': (r'^filetes? (de )?pechuga (de )?pollo', r'empanad|rellen|marinad|adobad|finas hierbas|cordon'),
    'Tortillas de trigo integral': (r'^tortillas de (trigo integrales|avena)', r''),
    'Aguacate': (r'^aguacates?', r'guacamole|salsa|cremoso|congel'),
    'Lechuga': (r'^lechuga( iceberg| romana| hoja de roble|$)|^cogollos?', r'bolsa|mezcla|ensalada'),
    'Zanahoria': (r'^zanahorias?', r'rallada|baby|bastones|congel|zumo'),
    'Judías verdes (bolsa microondas)': (r'judias? verdes?', r'cocid|planas|frescas|bote|tarro|redonda'),
    'Gambas peladas': (r'gambas? peladas?|gamba pelada', r'ajillo|rebozad|cocid|surimi'),
    'Champiñones laminados': (r'champinon.*lamin|champinon.*fileteado', r'conserva|bote|tarro|ajillo'),
    'Ensalada verde (bolsa)': (r'^ensalada mezcla', r'maxi'),
    'Salmón (lomo)': (r'^(lomo|lomos|filete|filetes) de salmon|^salmon (lomo|filete|fresco)', r'ahumad|marinad|congel|hamburguesa|sushi|carpaccio|tartar'),
    'Boniato': (r'^boniatos?|^batatas?', r'chips|fritas|congel|crema|asado'),
    'Limón': (r'^limon(es)?$|^limon(es)? (malla|granel|bolsa|eureka|verna)|^limones', r'zumo|exprimido|te|refresco|helado'),
    'Merluza (lomos)': (r'^(lomos?|filetes?) de merluza|^merluza (lomos?|filetes?)', r'rebozad|empanad|salsa|varitas|hamburguesa|pescadilla|al huevo|grandes'),
    'Tofu firme': (r'^tofu', r'ahumado|sedoso|postre|hamburguesa'),
    'Verduras para wok (congeladas)': (r'wok|salteado de verduras|verduras para saltear', r'pollo|gamba|fideo|noodle|arroz|ternera|salsa'),
    'Salsa de soja baja en sal': (r'salsa de soja', r'teriyaki|agridulce'),
    'Jengibre': (r'^jengibre', r'te|infusion|caramelo|bebida|polvo|molido|refresco'),
    'Espinacas frescas': (r'^espinacas?', r'congel|crema|cocinad|bote|tarro|garbanzo|lasana|pizza'),
    'Pimentón dulce': (r'^pimenton dulce', r'ahumado'),
    'Alubias rojas cocidas (bote)': (r'^alubias? cocidas? rojas?', r''),
    'Cebolla': (r'^cebollas?( dulce| malla| granel| blanca| amarilla|$)', r'morada|roja|frita|crujiente|caramelizada|congel|picada|deshidratada|polvo'),
    'Queso rallado': (r'^queso rallado|^rallado', r'pizza|4 quesos|cuatro quesos|fundir|light'),
    'Vasito de quinoa': (r'quinoa', r'tortitas|ensalada|harina|hamburguesa|copos|cereales|galleta|muesli'),
    'Canónigos o rúcula': (r'^canonigos|^rucula', r'mezcla|ensalada'),
    'Pisto (bote o brik)': (r'pisto', r'empanadilla'),
    'Bonito del norte (lata)': (r'^bonito del norte', r'escabeche|tomate|ventresca|pack 6'),
    'Pasta integral': (r'(espagueti|macarron|penne|fusilli|tallarin|hélices|helices|pajarita|plumas|tiburon|pasta).*integral', r'fresca|rellen|sin gluten|lentej|garbanzo'),
    'Calabacín': (r'^calabacin', r'crema|congel|espagueti|tiras|rallado'),
    'Tomate triturado': (r'^tomate (triturado|tamizado|troceado pelado|entero pelado|rallado)', r''),
    'Orégano': (r'^oregano', r''),
    'Pechuga de pollo': (r'^pechuga.*pollo|^filetes? de pechuga.*pollo', r'empanad|rellen|marinad|adobad|pavo|asad|cocid|lonchas|loncheado|finas|cordon|nuggets|tiras|dados|fiambre'),
    'Brócoli': (r'^brocoli', r'congel|crema|bocado|arroz|rallado'),
    'Lentejas rojas (secas)': (r'^lentejas? rojas?', r'cocid|pasta|harina'),
    'Cúrcuma': (r'^curcuma', r'bebida|infusion|te'),
    'Dorada en filetes': (r'^(filetes? de )?dorada', r'congel|sal|entera|racion'),
    'Alubias negras cocidas (bote)': (r'^alubias? negras?|^frijoles? negros?|^judias? negras?', r'salsa|chile'),
    'Tortillas de maíz': (r'tortillas?.*maiz', r'chips|nachos|integral'),
    'Cebolla morada': (r'^cebollas? (morada|roja)', r'encurtid|frita|caramelizada|vinagre'),
    'Lombarda rallada': (r'lombarda', r'cocid|bote|tarro|vinagre'),
    'Lima o limón': (r'^limas?$|^limon(es)?$|^limones', r''),
    'Bacalao desalado (lomos)': (r'bacalao.*(desalado|punto de sal).*(lomo|morro|filete)|^(lomos?|morro|filetes?) de bacalao', r'rebozad|empanad|salsa|ahumad|confitado|seco|salado$|tortilla|croqueta|migas'),
    'Solomillo de pavo': (r'solomillo.*pavo', r'marinad|adobad|relleno|ahumad|asado|lonchas'),
    'Mostaza': (r'^mostaza', r'miel|salsa'),
    'Leche': (r'^leche (entera|semidesnatada|desnatada)', r'sin lactosa|polvo|condensada|evaporada|chocolate|cacao|fresa|vainilla|batido|calcio|fibra|omega|crecimiento|cabra|oveja|ecologic|edulcor'),
    'Romero': (r'^romero', r''),
    'Noodles de arroz': (r'(fideos?|noodles?).*arroz|tallarines de arroz', r'sopa|caldo|pollo|ternera|gamba|salsa|vaso|sabor'),
    'Brotes de soja': (r'brotes? de soja|germinados de soja', r''),
    'Noodles integrales': (r'^noodles de arroz', r'', 'No hay noodles integrales en la web: noodles de arroz'),
    'Repollo o col china': (r'^repollo|^col china|^col (rizada|blanca)', r'ensalada|cocid|bote|coleslaw'),
    'Calabaza en dados': (r'^calabaza', r'crema|pipas|semillas|congel|pure'),
    'Eneldo o perejil': (r'^eneldo|^perejil', r''),
    'Coliflor': (r'^coliflor', r'congel|arroz|rallad|crema|gratin'),
    'Leche de coco ligera': (r'^leche de coco|^crema de coco', r''),
    'Curry suave': (r'^curry', r'salsa|picante|pasta'),
    'Apio': (r'^apio', r'nabo|rabano|sal'),
    'Trucha limpia': (r'trucha', r'ahumad|marinad|salmon y trucha'),
    'Magro o lomo de cerdo en dados': (r'^lomo de cerdo trozo|^pieza cabeza lomo de cerdo|^filetes lomo de cerdo (extra tiernos|corte fino|familiar)$', r'', 'Córtalo tú en dados'),
    'Carne picada de ternera': (r'^(carne )?picad[oa].*(ternera|vacuno)|^preparado.*picad[oa].*(ternera|vacuno)', r'cerdo|mixt|pollo|hamburguesa|albondiga'),
    'Lubina (filetes)': (r'lubina', r'congel|sal|entera|racion|salsa'),
    'Contramuslos de pollo sin piel': (r'contramuslos?.*pollo', r'empanad|marinad|adobad|asad|alas'),
    'Manzana': (r'^manzanas?( golden| fuji| gala| pink| roja| verde| granny| royal| reineta| malla| granel|$)', r'compota|zumo|asada|deshidratad|chips|tarta|pure|bolsita|troceada'),
    'Tomillo': (r'^tomillo', r''),
    'Carne picada de pavo': (r'picad[oa].*(pavo|pollo)$', r'', 'No hay picada de pavo en la web: picada de pollo'),
    'Pan rallado integral': (r'pan rallado.*integral|rallado integral', r''),
    'Arroz integral': (r'^arroz integral', r'cocido|vaso|vasito|tortitas|sin gluten|microondas'),
    'Lentejas pardinas (secas)': (r'^lentejas? pardinas?', r'cocid|chorizo|bote|tarro'),
    'Laurel': (r'^laurel|hojas? de laurel', r''),
    'Bacalao desalado (migas)': (r'(migas|desmigado|tiras).*bacalao|bacalao.*(migas|desmigado|tiras)', r'rebozad|ahumad|seco|salado$|croqueta|tortilla'),
    'Ternera para guisar': (r'^tacos de vacuno.*guisar|^trozo de vacuno para cocido|^carrillada de vacuno congelado', r''),
    'Guisantes': (r'^guisantes?', r'jamon|cebolla|bote|tarro|wasabi|snack|tostad|harina'),
    'Alubias blancas cocidas (bote)': (r'^alubias? cocidas? blancas?', r''),
    'Puerro': (r'^puerros?', r'crema|congel|sopa'),
    'Sepia limpia en dados': (r'sepia', r'rebozad|empanad|tinta|salsa|ajillo|huevas'),
    'Judías verdes planas': (r'judias? verdes? planas?|judia plana', r'cocid|bote|tarro'),
    'Caldo de pescado': (r'caldo de pescado|fumet', r'pastilla|cubo|polvo|sopa de pescado'),
    'Base de pizza integral': (r'^masa fresca pizza de cereales', r'', 'No hay base integral en la web: masa de cereales y semillas'),
    'Mozzarella fresca': (r'mozzarella', r'rallad|pizza|light|bocado|perla|palitos'),
    'Rúcula': (r'^rucula', r'mezcla|ensalada'),
    'Tempeh': (r'tempeh', r''),
    'Sésamo': (r'^semillas? (de )?sesamo|^sesamo', r''),
    'Pepinillos en vinagre': (r'^pepinillos?', r'rodajas.*dulce|agridulce|ketchup'),
    'Aceitunas': (r'^aceitunas?', r'rellenas?|pate|crema|picantes?|anchoa|pimiento|negras sin hueso'),
    'Corazones de alcachofa (bote o congelados)': (r'^corazones de alcachofa', r''),
    'Setas variadas': (r'^setas?|^seta|^shiitake|^boletus|^champinon( portobello)?', r'congel|crema|salteado|risotto|bote|tarro|ajillo|laminad|caldo|deshidratad'),
    'Kéfir natural': (r'kefir natural', r'mezcla'),
    'Cebada perlada': (r'cebada', r'tostad|bebida|malta|cafe|soluble|copos'),
    'Yogur natural': (r'^yogur natural|^yogur griego natural', r'azucar|azucarad|edulcorad|sabor|fresa|limon|stracciatella|coco|desnatado con|griego con|0% con|cremoso con|macedonia|cereales|vainilla'),
    'Espárragos trigueros': (r'esparragos? trigueros?|esparragos? verdes?', r'congel|bote|tarro|crema|tortilla|lata|plancha'),
    'Tahini': (r'tahin', r''),
    'Judías verdes': (r'^judias? verdes?', r'cocid|bote|tarro|congel|microondas|planas'),
    'Harina': (r'^harina de trigo', r'integral|fuerza|reposteria|bizcocho|repostería|maiz'),
    'Berenjena': (r'^berenjenas?', r'crema|congel|rebozad|frita|pate'),
    'Soja texturizada fina': (r'soja texturizada|proteina de soja texturizada', r''),
    'Gambas o langostinos pelados': (r'(gambas?|langostinos?) pelad', r'ajillo|rebozad|cocid|surimi|salsa'),
    'Pan integral tostado o picos integrales': (r'(picos?|regañ\w*|biscote|pan tostado|tostadas?).*integral|integral.*(picos?|tostad)', r'sin gluten|sesamo'),
    'Queso fresco': (r'queso fresco|queso de burgos|queso batido', r'sabor|desnatado con|fresa|light con|cabra con'),
    'Calamar limpio': (r'^calamar|^pota limpia', r'rebozad|romana|andaluza|tinta|salsa|americana|aceite|relleno|ajillo'),
    'Harina integral': (r'harina.*integral', r'maiz|garbanzo'),
    'Cuscús integral': (r'cuscus|cous ?cous', r'sabor|preparado|verduras|pollo'),
    'Maicena': (r'maicena|harina fina de maiz|almidon de maiz', r''),
}

PROTECTED_FRESH = {'fruta', 'pesc', 'carn'}


def recipe_ingredients():
    with open(os.path.join(ROOT, 'recipes.js'), encoding='utf-8') as fh:
        s = fh.read()
    seen = {}
    for n, q, u, sec in re.findall(r"\['([^'\]]+)', ([\d.]+), '([^']*)', '(\w+)'\]", s):
        seen.setdefault(n, sec)
    return seen


def catalog():
    cats = get('/categories/', 'categories.json')
    products = {}
    for top in cats['results']:
        for sub in top['categories']:
            data = get(f"/categories/{sub['id']}/", f"cat_{sub['id']}.json")
            for c in data.get('categories', []):
                for p in c.get('products', []):
                    p['_cat'] = f"{top['name']} › {c['name']}"
                    products[p['id']] = p
    return list(products.values())


SKIP_CATS = re.compile(r'mascota|limpieza|cuidado|maquillaje|fitoterapia|bebe|higiene|perfum')


def candidates(products, include, exclude):
    inc, exc = re.compile(include), re.compile(exclude) if exclude else None
    out = [p for p in products if p.get('published', True) and not SKIP_CATS.search(norm(p['_cat']))
           and inc.search(norm(p['display_name']))
           and not (exc and exc.search(norm(p['display_name'])))]
    # Los más genéricos primero (nombre corto), luego por precio de referencia.
    out.sort(key=lambda p: (len(p['display_name']), float(p['price_instructions'].get('reference_price') or 999)))
    return out[:MAX_CANDIDATES]


def clean_html(s):
    s = re.sub(r'<[^>]+>', ' ', str(s or ''))
    return re.sub(r'\s+', ' ', s).strip()


def compact(p, detail):
    pi = p['price_instructions']
    ni = (detail or {}).get('nutrition_information') or {}
    num = lambda v: float(v) if v not in (None, '') else None
    return {
        'id': p['id'], 'name': p['display_name'], 'pack': p.get('packaging') or '',
        'img': (p.get('thumbnail') or '').replace('h=300&w=300', 'h=160&w=160'),
        'url': p.get('share_url') or '',
        'price': num(pi.get('unit_price')), 'size': num(pi.get('unit_size')), 'fmt': pi.get('size_format') or '',
        'units': pi.get('total_units'), 'approx': bool(pi.get('approx_size')),
        'bulk': num(pi.get('bulk_price')), 'ref': pi.get('reference_format') or '',
        'byWeight': pi.get('selling_method') == 2 or bool((detail or {}).get('is_variable_weight')),
        'ingr': clean_html(ni.get('ingredients')).replace('Ingredientes:', '').strip()[:900]
    }


def main():
    products = catalog()
    ing = recipe_ingredients()
    missing_map = [n for n in ing if n not in MAP]
    out, empty = {}, []
    for name, sec in ing.items():
        if name not in MAP:
            continue
        inc, exc, *note = MAP[name]
        cands = candidates(products, inc, exc)
        if not cands:
            empty.append(name)
            continue
        items = []
        for p in cands:
            detail = get(f"/products/{p['id']}/", f"prod_{p['id']}.json", max_age_h=24 * 7)
            items.append(compact(p, detail))
        out[name] = {'note': note[0], 'p': items} if note else {'p': items}
    today = datetime.date.today().isoformat()
    js = ('// Generado por tools/mercadona.py — productos de la tienda online de Mercadona.\n'
          '// Precios aproximados del ' + today + '; vuelve a generarlo para actualizarlos.\n'
          f'const MERCADONA = {{ date: {json.dumps(today)}, items: ')
    js += json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ' };\n'
    with open(os.path.join(ROOT, 'mercadona.js'), 'w', encoding='utf-8') as fh:
        fh.write(js)
    print(f'{len(products)} productos en el catálogo; {len(out)} ingredientes con producto.')
    if missing_map:
        print('Sin regla:', ', '.join(missing_map))
    if empty:
        print('Sin producto:', ', '.join(empty))


if __name__ == '__main__':
    main()
