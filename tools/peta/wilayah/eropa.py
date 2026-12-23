"""Wilayah Eropa: 1939 dan 1941. Pusat 50N 22E, 5760 x 4320 km."""
KM, TEKSTUR = (5760, 4320), (4096, 3072)
PUSAT = (50, 22)                       # lintang, bujur
KOTAK = (-48, 20, 92, 82)              # kotak lintang/bujur kasar: bujur0, lintang0, bujur1, lintang1
UBIN = (21, 11, 47, 27)                # ubin terrarium z6: x0, y0, x1, y1
TAHUN = (1939, 1941)
DANAU = ('ne_10m_lakes', 'ne_10m_lakes_europe')
SUNGAI = ('ne_10m_rivers_lake_centerlines', 'ne_10m_rivers_europe')
BOLA = True                            # tekstur bola dunia untuk menu dipanggang bersama Eropa

SU = set('GEO ARM AZE KAZ UZB TKM RUS BLR UKR KAB'.split())
MAP = dict(AUT='DE', DEU='DE', CZE='DE', POL='PL', SVK='SK', HUN='HU', ROU='RO', MDA='RO', FRA='FR', MCO='FR', DZA='FR', TUN='FR', MAR='FR', SAH='FR', SYR='FR', LBN='FR', MLI='FR', MRT='FR', NER='FR',
  GBR='UK', IMN='UK', JEY='UK', GGY='UK', CYP='UK', CYN='UK', MLT='UK', EGY='UK', ISR='UK', PSX='UK', PSE='UK', JOR='UK', KWT='UK', GIB='UK', WSB='UK', ESB='UK', CNM='UK', SDN='UK', IRL='IE', ISL='IS',
  ITA='IT', SMR='IT', VAT='IT', ALB='IT', LBY='IT', ESP='ES', AND='ES', PRT='PT', NOR='NO', SWE='SE', FIN='FI', ALD='FI', DNK='DK', FRO='DK', GRL='DK', NLD='NL', BEL='BE', LUX='BE', CHE='CH', LIE='CH',
  SVN='YU', HRV='YU', BIH='YU', SRB='YU', MNE='YU', KOS='YU', MKD='YU', BGR='BG', GRC='GR', TUR='TR', EST='EE', LVA='LV', LTU='LT', IRQ='IQ', IRN='IR', SAU='SA')
KODE = ['--', 'DE', 'SU', 'UK', 'FR', 'IT', 'PL', 'ES', 'PT', 'IE', 'IS', 'NO', 'SE', 'FI', 'DK', 'NL', 'BE', 'CH', 'SK', 'HU', 'RO', 'YU', 'BG', 'GR', 'TR', 'EE', 'LV', 'LT', 'IQ', 'IR', 'SA', 'VI']
OCC = set('59 62 80 02 08 60 76 27 14 50 35 22 29 56 44 49 53 72 61 28 45 41 37 75 77 78 91 92 93 94 95 10 51 52 55 54 57 67 68 88 70 90 25 39 21 89 58 18 71 79 85 17 16 33 40 64 86'.split())


def pemilik(rec, year):
    a, iso = rec['adm0_a3'], rec['iso_3166_2'] or ''
    c = 'SU' if a in SU else MAP.get(a, '--')
    if iso == 'RU-KGD': c = 'DE'
    if iso in ('PL-ZP', 'PL-LB', 'PL-DS', 'PL-OP', 'PL-WN'): c = 'DE'
    if iso == 'LT-KL': c = 'DE'
    if iso in ('UA-07', 'UA-56', 'UA-26', 'UA-46', 'UA-61', 'BY-BR', 'BY-HR', 'LT-VL') and year == 1939: c = 'PL'
    if iso == 'UA-21': c = 'HU'
    if iso == 'UA-77': c = 'RO' if year == 1939 else 'SU'
    if year == 1941:
        if a in ('MDA', 'EST', 'LVA') or (a == 'LTU' and iso != 'LT-KL'): c = 'SU'
        elif iso == 'PL-PD': c = 'SU'
        elif a == 'POL' or c in ('DK', 'NL', 'BE', 'NO', 'YU', 'GR'): c = 'DE'
        elif a == 'FRA': c = 'DE' if iso[3:] in OCC else 'VI'
        elif c == 'FR': c = 'UK' if a in ('SYR', 'LBN') else 'VI'
        elif c == 'IS': c = 'UK'
    return c


# selat sempit yang bisa dilintasi (lambat)
SELAT = [((28.9, 41.0), (29.3, 41.05)), ((26.3, 40.15), (26.8, 40.1)), ((12.4, 55.6), (13.2, 55.6)), ((10.7, 55.35), (11.3, 55.35)), ((9.6, 55.5), (9.9, 55.4)),
         ((15.5, 38.2), (15.8, 38.2)), ((36.4, 45.3), (36.9, 45.3)), ((23.3, 58.6), (23.6, 58.7)), ((22.4, 58.55), (22.6, 58.6)), ((23.5, 38.45), (23.7, 38.4)), ((11.9, 54.9), (11.9, 55.05)), ((33.0, 31.2), (32.2, 30.0))]

GANTI = {'Volgograd': 'Stalingrad', 'Saint Petersburg': 'Leningrad', 'St. Petersburg': 'Leningrad', 'Kaliningrad': 'Königsberg', 'Samara': 'Kuibyshev', 'Nizhny Novgorod': 'Gorky', 'Yekaterinburg': 'Sverdlovsk',
         'Donetsk': 'Stalino', 'Dnipro': 'Dnipropetrovsk', 'Dnipropetrovsk': 'Dnipropetrovsk', 'Gdańsk': 'Danzig', 'Gdansk': 'Danzig', 'Wrocław': 'Breslau', 'Wroclaw': 'Breslau', 'Szczecin': 'Stettin', 'Tver': 'Kalinin', 'Podgorica': 'Titograd', "Luhansk": 'Voroshilovgrad', 'Perm': 'Molotov'}
