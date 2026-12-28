# Sonsuz Ufuk

Calistirmak icin klasorde `python3 -m http.server 8000` yazip http://localhost:8000 adresini ac (dosyaya cift tiklamak calismaz). GitHub Pages'e oldugu gibi yuklenebilir.

- `assets/P51_LOD0.glb`, `P51_LOD1.glb`: yedek P-51. Kendi modelini ayni adlarla koy; burun Blender'da -Y, kemikler: propeller, aileron_L/R, elevator, rudder, flap_L/R.
- `assets/map_*.png`: Blender haritalarinin yukseklik verisi (fark kodlu; cozumu js/gfx.js loadMap), flow_*.jpg = su akisi.
- `js/world.js`: haritalari birlestiren sonsuz dunya. `js/gfx.js`: isik, deniz, bulut, arazi. `js/main.js`: ucus, silah, yapay zeka. `js/planes.js`: ucak degerleri.
- `js/net.js`: cok oyunculu (WebRTC, PeerJS). `js/places.js`: havalimanlari ve gemiler. `assets/havalimani.glb`, `ucak_gemisi.glb`, `muhrip.glb`, `yuk_gemisi.glb` Blender'dan cikti.
- P-51 icin takim animasyonu: `Gear_Retract` adli eylem ve `gear_wheel_L` kemigi olmali.
