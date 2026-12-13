# Laboratorio virtual ETSIE

Simulador educativo en español para estudiar hormigón y acero corrugado. Proyecto independiente para alumnado de Arquitectura Técnica. La maquinaria tridimensional es una recreación paramétrica. No acredita el inventario actual de la UPV ni sustituye prácticas, ensayos reales o normas completas.

[Abrir el laboratorio](https://adrianstoot.github.io/LABORATORIO-VIRTUAL-ETSIE/)

## Uso

- Selecciona la ficha H01 para cambiar de ensayo. Ajusta la muestra y su estado. Los cambios reinician la adquisición.
- Abre «Montaje y equipo» para retirar una muestra, configurar accesorios o practicar el montaje. Usa la mano cerrada para arrastrarla con la protección abierta. El acoplamiento corrige la orientación y centra la muestra. El calibre muestra las dimensiones del modelo.
- Arrastra la cámara, usa la rueda y haz doble clic en una pieza para enfocar. El desplegable junto al encuadre da acceso al taller, a la mesa y a la consola.
- Pulsa Espacio para iniciar o pausar y la flecha derecha para avanzar un paso. Los multiplicadores afectan al reloj virtual. El control de carga trabaja en las unidades del ensayo.
- Abre «Informe» para ver el monitor de adquisición en marcha. La curva discontinua es una referencia del modelo o una segunda muestra. Puedes revisar puntos pasados con la línea temporal.
- La galería guarda los registros en IndexedDB, dentro del navegador y del origen web actual. Para conservarlos fuera de ese dispositivo exporta el PDF o el CSV. La adquisición no se envía a ningún servidor.

## Modelos y alcance

| Código | Tratamiento |
|---|---|
| H01 | Compresión con tangente inicial, daño y ablandamiento exponencial. Se detiene a 2.000 kN. |
| H02 | Flexión de viga biapoyada, carga central o dos fuerzas simétricas. Se informa la fuerza total. |
| H03 | Tracción por compresión diametral de cilindro. Bandas y plano de fisuración. |
| [H04](https://adrianstoot.github.io/LABORATORIO-VIRTUAL-ETSIE/#H04) | Cono de Abrams, llenado, picado, enrase, retirada y clasificación de la consistencia. |
| A01 | Euler y amplificación de segundo orden hasta primera plastificación. Estabilidad didáctica. |
| A02 | Doblado con curvatura impuesta. Mandriles del artículo 34.2 del Código Estructural. Se estima la fuerza desde el momento plástico y el brazo resistente. |
| A03 | Ley axial con fluencia, endurecimiento, reducción de sección y recuperación. |

Se emplean mm, N y MPa, con presentación de fuerza en kN. Los modelos reducidos describen tendencias sin calibración experimental propia. La resistencia media de partida del hormigón es fck + 8 MPa. La influencia de edad, defectos, contacto, humedad, rozamiento, pérdida de sección y daño utiliza leyes equivalentes. Los valores tras el pico, los patrones de rotura, la apertura, la caída de fragmentos y la recuperación son aproximaciones didácticas. Los vectores indican el sentido de las acciones. Los mapas se basan en campos simplificados de sección y valores nominales. No hay análisis por elementos finitos ni una malla de cálculo. La geometría de renderizado no mide fisuras. La compresión se muestra como magnitud positiva en el monitor y negativa en el mapa.

En H04 se idealiza un material viscoplástico. Se iguala la tensión umbral ajustada por dosificación a una escala de peso propio proporcional al cuadrado de la altura relativa. El coeficiente geométrico del modelo es 0,19. La evolución temporal incluye relajación y pérdida de confinamiento al levantar el cono. Se conserva el volumen del perfil axisimétrico ideal. Las irregularidades son visuales. Los criterios de corte y colapso se usan como ejemplos, no como predicciones validadas.

La configuración de referencia cubre parte de las comprobaciones del ensayo. La biblioteca señala velocidades docentes cuando no se reproduce un protocolo normalizado completo. Los ejercicios son propios. Sin validez de certificación experimental.

## Desarrollo y comprobación

Node.js 22, navegador moderno con WebGL 2 y aceleración gráfica. La compilación genera un sitio estático con rutas relativas. El proyecto no usa claves de servicio.

```sh
npm ci
npm test
npm run dev
npm run build
npm run preview
```

Con el servidor de desarrollo abierto en 127.0.0.1:5173, instala Chromium con `npx playwright install chromium` y ejecuta `node tests/run.js` y `node tests/controls.js`. Las capturas y exportaciones se escriben en `output/playwright`. La variable `URL` permite probar otro servidor. Los navegadores y GPUs pueden variar en antialiasing y tono.

## Referencias

- [Código Estructural, RD 470/2021](https://www.boe.es/buscar/doc.php?id=BOE-A-2021-13681), artículo 34.2 y tablas de mandriles.
- [Guía docente UPV 10013, 2024/25](https://gdocu.upv.es/alfresco/service/api/internal/shared/node/content/lyu69vyrRoKgrAr2viYBKw?a=true.pdf) y [trabajo UPV con referencia al laboratorio del DCAR](https://riunet.upv.es/bitstreams/1505de3a-354a-4f31-b14a-33690ac2858f/download#page=111).
- [UNE-EN 12350-2:2020](https://tienda.aenor.com/p/norma-une-en-12350-2-2020-n0063378) y [EN 12350-2:2019](https://cdn.standards.iteh.ai/samples/64380/68173c5f924b4a5083cdb5fa710f39c0/SIST-EN-12350-2-2019.pdf). Clases de consistencia del Código Estructural, tabla 33.5.a.
- Familias UNE-EN 12390, UNE-EN ISO 15630-1 y 6892-1, UNE 36065 y 36068. Consulta las ediciones de referencia en la biblioteca de la aplicación.
- [Poly Haven CC0](https://polyhaven.com/license) para [luz de taller](https://polyhaven.com/a/university_workshop), [hormigón](https://polyhaven.com/a/rough_concrete), [áridos](https://polyhaven.com/a/gravel_embedded_concrete), [pavimento](https://polyhaven.com/a/concrete_floor_02) y [chapa](https://polyhaven.com/a/metal_plate).
- Three.js, Lucide, jsPDF, Manrope, IBM Plex Mono y Barlow Condensed. Se incluyen avisos de licencia en el sitio.
