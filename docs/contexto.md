# Demo para Mindden: "¿Cuánto compro?"

Mini-demo técnica y de producto para acompañar mi candidatura espontánea a Mindden (Alicante). El objetivo es enseñar trabajo hecho en lugar de mandar solo el CV, y mostrar mi perfil híbrido: fullstack, IA aplicada y criterio de producto e interfaz.

---

## 1. Contexto y objetivo

- Quiero pasar de un rol fullstack tradicional a un perfil más fuerte en producto, fullstack e IA aplicada.
- La estrategia es preparar una mini-demo por empresa, empezando por Mindden.
- La demo debe ser un prototipo funcional hecho en 1–2 tardes, con un vídeo de 20–35 segundos.
- No debe ser un chat con IA ni un panel genérico. Tiene que mostrar:
  - Una interfaz limpia que se entienda en 20 segundos.
  - Explicación clara de por qué el sistema recomienda algo.
  - Control humano: cambiar prioridades y ver cómo cambia el resultado al instante.
  - Aprobación humana y registro de decisiones.

## 2. Por qué Mindden y por qué esta idea

Qué hace Mindden (según su web):

- Ingeniería y consultoría de IA aplicada: analítica, automatización y agentes de IA desplegados sobre los sistemas que el cliente ya tiene (ERP, CRM, SCADA), sin migraciones y medidos contra un KPI.
- Plataforma propia:
  - **Process Mining:** reconstruye el proceso real desde los registros de eventos, lo cuantifica en euros y permite simular mejoras.
  - **Weaver:** orquestación de agentes con permisos por rol, trazabilidad y coste por agente.
  - **Engram:** memoria de conocimiento compartida entre agentes.
- Dan mucha importancia a controlar el coste de la IA (por agente, modelo y área), al despliegue cloud u on-premise y al uso de varios modelos.
- Casos publicados relevantes:
  - Previsión de demanda explicable por referencia, integrada con el plan de compras y el ERP (−85 % roturas de stock en productos clave).
  - Optimización de stock y capital circulante (−22 % capital inmovilizado).
- Unos 215 profesionales, con departamentos de IA, datos, automatización industrial y UX y diseño 3D.
- Unas 30 % de sus incorporaciones llegaron por candidatura espontánea, y su entrevista técnica se basa en problemas reales.

La demo se inspira directamente en sus casos de previsión de demanda y stock, y refleja su forma de trabajar: el cálculo es fiable, la IA explica, la persona decide y todo queda registrado.

---

## 3. El producto

### Qué es

Una aplicación web que ayuda a la persona de compras de **Kadencia**, una marca ficticia de ropa de ciclismo, a decidir cuántas unidades pedir de cada producto para la temporada **Primavera 2027**.

El problema que resuelve:
- Si compras poco, te quedas sin stock y pierdes ventas.
- Si compras mucho, tienes dinero parado en el almacén.

La app recomienda un punto medio, explica por qué y deja la decisión final a una persona.

### La pantalla (una sola)

1. **Arriba, dos números grandes:**
   - Riesgo de quedarse sin stock.
   - Dinero que previsiblemente quedará parado en el almacén.
2. **Un deslizante:** "No quedarme sin stock" ↔ "No tener dinero parado".
3. **Lista de productos** (maillot, culotte, chaqueta cortavientos, chaleco, guantes, calcetines, gorra, manguitos). Cada fila muestra la previsión de ventas y la cantidad recomendada.

### Qué puede hacer el usuario

- **Mover el deslizante:** todas las cantidades y los dos números grandes cambian al instante, con animación.
- **Pulsar un producto:** se abre un panel con el porqué en lenguaje normal (por ejemplo: "Recomiendo 340 unidades porque en primavera las ventas suben un 40 % y el año pasado se agotó en abril") y el desglose de cada factor.
- **Corregir a la IA:** cambiar un factor ("este año hay campaña con un equipo pro") y ver cómo se recalcula la recomendación.
- **Aprobar el pedido:** nada sale sin aprobación. Al aprobar queda un registro con quién aprobó, con qué ajustes, qué modelo de IA se usó y cuánto costó.

---

## 4. Cómo funciona por dentro

### Idea clave

**La IA no hace las predicciones.** El cálculo es matemática fija: rápida, reproducible y explicable. La IA (un modelo de lenguaje) solo hace dos cosas:

1. Redactar las explicaciones a partir del desglose ya calculado.
2. Entender correcciones escritas en lenguaje natural y convertirlas en cambios de factores.

Esta separación es el principal argumento técnico de la demo: demuestra saber dónde tiene sentido usar un modelo de lenguaje y dónde no.

### Terminología

- **Modelo de previsión (forecasting):** calcula cuánto se va a vender a partir de datos históricos. En la demo es una fórmula con datos fijos.
- **Modelo de lenguaje (LLM):** el tipo de IA como ChatGPT o Claude. Redacta textos y entiende lo que escribe el usuario. En la demo, explica.
- **Control humano (human-in-the-loop):** la persona valida, corrige o anula la decisión.
- **Análisis "what-if" o de sensibilidad:** cambiar parámetros y ver cómo varía el resultado.
- **Explicabilidad:** por qué el sistema recomienda algo.
- **Trazabilidad:** registro de qué datos, qué parámetros y qué decisión humana hubo.

### Qué es el forecasting

Prever cuánto se va a vender mirando cuánto se vendió en el pasado. Las ventas siguen patrones que se repiten, y se descomponen en cuatro partes:

1. **Nivel:** cuánto se vende de media (las "ventas base").
2. **Tendencia:** si crece o decrece año a año.
3. **Estacionalidad:** el patrón que se repite cada año (en ciclismo, el pico de primavera).
4. **Ruido:** lo que no se puede explicar. No se puede prever, pero sí medir cuánto suele haber, y de ahí sale la incertidumbre de cada producto.

Métodos reales, de más simple a más complejo:
- Lo mismo que el año pasado, ajustado por la tendencia.
- Métodos estadísticos clásicos (Holt-Winters, ARIMA).
- Aprendizaje automático, que además usa información externa (campañas, precio, tiempo, eventos).

La calidad de una previsión se mide comparando lo previsto con lo que realmente se vendió.

### La fórmula de la demo

**Previsión por producto:**

```
previsión = ventas base × temporada × tendencia × campaña
```

Ejemplo (maillot): 250 × 1,4 × 1,05 × 1,0 ≈ 368 unidades.

Cada factor se guarda por separado con una etiqueta que explica de dónde sale. Eso es lo que permite mostrar el "por qué".

**Colchón según el deslizante (stock de seguridad):**

- El deslizante fija un **nivel de servicio** entre el 50 % y el 99 %: la probabilidad de no quedarse sin stock.
- Cada producto tiene una **incertidumbre** (cuánto se puede desviar la demanda real de la prevista).
- Con estadística estándar de gestión de stock (distribución normal):
  - `sigma = previsión × incertidumbre`
  - `z = inversa de la normal(nivel de servicio)`
  - `cantidad recomendada = previsión + z × sigma`
- Riesgo de rotura ≈ 1 − nivel de servicio.
- Dinero parado = unidades sobrantes esperadas × coste unitario, con `sobrante esperado = (q − mu) × Φ(z) + sigma × φ(z)`.

### Demo frente a producción

- **Se mantiene igual:** la parte del colchón y el deslizante, y toda la interfaz (deslizante, porqué, corrección, aprobación).
- **Cambiaría:**
  - Los factores se calcularían a partir del histórico de ventas del ERP, no se escribirían a mano. La incertidumbre saldría de los errores de previsiones pasadas.
  - Normalmente se trabajaría por mes o semana y por talla o color.
  - Si hiciera falta más precisión, se usaría un modelo estadístico o de aprendizaje automático. En ese caso el resultado ya no es un simple producto de factores, y explicarlo requiere técnicas específicas: es justo el reto de la previsión explicable.

La fórmula de la demo es la versión más simple de un modelo real y válido.

---

## 5. Enfoque técnico

- **Stack:** Vite + React + TypeScript + Tailwind CSS + Framer Motion.
- **Datos:** ficticios, en un fichero TypeScript. Sin base de datos.
- **Lógica:** funciones puras, testeadas con Vitest.
- **Estado:** `useState` / `useMemo`. Sin estado global complejo.
- **IA:** una única función serverless que llama al modelo de lenguaje (para no exponer la clave), con textos precalculados de respaldo para que la grabación no dependa de la latencia.
- **Coste visible:** cada explicación muestra el modelo usado, los tokens y el coste. Opción de modelo local (Ollama) como guiño a su despliegue on-premise.
- **Feedback visual:** microinteracciones y animaciones sutiles (reordenado de la lista, números que cambian, aparición del panel y del registro).
- **Despliegue:** Vercel, para tener un enlace vivo además del vídeo.

### Estructura inicial

```
cuanto-compro/
  src/
    data/products.ts
    engine/forecast.ts
    engine/stats.ts
    engine/forecast.test.ts
    types.ts
```

---

## 6. Plan de trabajo

1. **Datos inventados y cálculo**, sin pantalla.
2. **Pantalla principal:** lista de productos, los dos números grandes y el deslizante.
3. **Panel del "por qué"** y opción de corregir a la IA.
4. **Botón Aprobar** y registro de decisiones.
5. **IA real** para las explicaciones, con textos de respaldo.
6. **Pulido:** animaciones, y grabar el vídeo.

### Prompt para Claude Code (paso 1)

```text
Crea un proyecto nuevo llamado "cuanto-compro" con Vite + React + TypeScript + Tailwind CSS + Framer Motion. De momento sin UI: solo estructura, datos y lógica.

Estructura:
src/
  data/products.ts      -> datos ficticios
  engine/forecast.ts    -> cálculo de previsión y recomendación (funciones puras)
  engine/stats.ts       -> utilidades estadísticas (CDF, PDF e inversa de la normal)
  engine/forecast.test.ts -> tests con Vitest
  types.ts

Datos (products.ts): 8 productos de una marca ficticia de ropa de ciclismo llamada "Kadencia" para la temporada Primavera 2027 (maillot, culotte, chaqueta cortavientos, chaleco, guantes, calcetines, gorra, manguitos). Cada producto tiene:
- id, nombre, categoría
- unitCost (€), unitPrice (€)
- baseDemand (unidades/temporada)
- factors: seasonality, trend, campaign (multiplicadores, p. ej. 1.4 = +40 %), cada uno con una etiqueta corta en español que explique de dónde sale ("Ventas de primavera +40 % respecto a la media anual")
- uncertainty (coeficiente de variación entre 0.15 y 0.40)
- lastSeasonNote opcional (p. ej. "Se agotó en abril de 2026")
Haz que los productos sean variados: unos estables, otros muy inciertos y uno con campaña activa.

Lógica (forecast.ts), todo funciones puras:
- forecastDemand(product, overrides?): devuelve la demanda esperada (mu) y el desglose de cada factor y su contribución en unidades. overrides permite al usuario sobrescribir un factor (p. ej. campaign = 1.3).
- recommendQuantity(product, serviceLevel, overrides?): con sigma = mu * uncertainty y z = inversa de la normal(serviceLevel), devuelve qty = ceil(mu + z * sigma), el stock de seguridad y el desglose.
- expectedLeftover(qty, mu, sigma): unidades sobrantes esperadas = (q - mu) * Φ(z) + sigma * φ(z), con z = (q - mu) / sigma.
- portfolioSummary(products, serviceLevel, overridesById): totales de unidades, inversión, riesgo medio de rotura (1 - serviceLevel ponderado por demanda) y dinero parado esperado (sobrante esperado × coste unitario).

stats.ts: implementa la inversa de la normal con el algoritmo de Acklam, sin dependencias externas.

Tests (Vitest): comprueba que la cantidad crece con el nivel de servicio, que con nivel de servicio 0.5 la cantidad ≈ mu, que el dinero parado crece con el nivel de servicio y que un override de campaña cambia la previsión.

Código limpio, tipado estricto y sin comentarios innecesarios. Al terminar, ejecuta los tests y muéstrame en consola una tabla con la recomendación de los 8 productos al 80 % y al 95 % de nivel de servicio.
```

### Qué revisar tras el paso 1

- Al pasar del 80 % al 95 % deben subir las unidades y el dinero parado.
- Los productos más inciertos deben subir más que los estables.
- Las cifras deben ser creíbles para una marca pequeña (cientos de unidades).

---

## 7. El vídeo (unos 30 segundos)

1. **0–5 s:** la lista con las recomendaciones.
2. **5–15 s:** mover el deslizante; todo se recoloca con animación.
3. **15–22 s:** abrir un producto, leer el porqué y corregirlo.
4. **22–30 s:** pulsar Aprobar y ver el registro.

### Cómo contarlo con honestidad

> La previsión está simulada con datos ficticios; en un caso real saldría del histórico del ERP. La IA no inventa cifras: explica el cálculo y traduce las correcciones del usuario. La máquina calcula, la IA explica y la persona decide.

---

## 8. Plan de envío (networking)

### Orden

1. **Candidatura espontánea** por el formulario de su web de empleo (no el correo general), con CV, enlace a la demo y al vídeo.
2. **Mensaje por LinkedIn al IT recruiter**, pidiéndole que la haga llegar al área técnica.
3. **Tech lead**, si acepta la solicitud de conexión pendiente.

### Por qué el recruiter

- Su trabajo es recibir perfiles y moverlos dentro de la empresa, y suele responder más que un perfil técnico.
- Escribir a un desarrollador cualquiera sin vínculo previo le pone en un compromiso. Solo merece la pena si hay algún vínculo (universidad, contactos en común) o si trabaja en IA o datos y publica contenido que se pueda comentar.

### Mensaje al recruiter (adaptar)

- Menos técnico, más encaje: quién soy, qué sé hacer (fullstack, ERP, IA aplicada, interfaces cuidadas), que me mudo a Alicante y en qué proyectos me veo.
- La demo como prueba: "He preparado una mini-demo inspirada en vuestro caso de previsión de demanda" + enlace al vídeo.
- Petición concreta: "¿Hay algún equipo donde encaje mi perfil? ¿Podrías hacérsela llegar al responsable del área de IA o de desarrollo?".
- Mencionar que ya envié la candidatura por la web.
- Dejar claro que estoy abierta a hablar aunque no haya oferta publicada.

### Mensaje a un perfil técnico (plantilla)

> Hola [nombre], soy Muriel, desarrolladora fullstack (ahora en el sector textil, con ERP y herramientas de planta) y me mudo a Alicante.
>
> He visto vuestro caso de previsión de demanda explicable y he montado una mini-demo inspirada en él: la previsión calcula, la IA explica y la persona decide y aprueba. 30 segundos: [enlace vídeo] · Demo: [enlace]
>
> Me encantaría trabajar en este tipo de proyectos en Mindden. ¿Te parece si lo comentamos 15 minutos? He enviado también la candidatura por vuestra web.

### Con el tech lead (solicitud pendiente)

- Comprobar si su perfil permite mensajes sin conexión, o usar InMail con la prueba gratuita de LinkedIn Premium.
- Opción: retirar la solicitud y reenviarla con nota y enlace cuando la demo esté lista (LinkedIn impide reinvitar durante unas semanas tras retirarla).
- Seguirle y comentar con criterio alguna publicación para que el nombre le suene.

### Otras vías

- Buscar en LinkedIn perfiles de Mindden con "IA", "data", "arquitecto", "project manager" o "Lab".
- Pedir presentación a quien me recomendó estas empresas, si conoce a alguien dentro.
- Universidad de Alicante y ecosistema local (Parque Científico, Distrito Digital, eventos de Alicante Futura).

### Seguimiento

- Si en una semana no hay respuesta, un solo mensaje breve.
- Si tampoco responde, pasar a la siguiente persona.

---

## 9. Siguientes empresas

- **1MillionBot:** IA conversacional y agéntica (plataforma Millie, infraestructura AIHUB), más de 200 proyectos en administraciones, universidades y empresas. Les preocupa llevar agentes del piloto a producción y el coste de tokens. Es donde más puedo brillar por mi experiencia con asistentes conversacionales, pero el listón técnico es más alto. Demo posible: reutilizar el panel de traza, coste y aprobación aplicado a un agente conversacional (fuente consultada, confianza, coste por turno y umbral de escalado a humano ajustable).
- **Bumerania:** robótica social (robots camareros en hostelería, robots de compañía para mayores), con sede en Elche. Donde más luciría el 3D, pero más alejada del perfil de producto, fullstack e IA aplicada.

**Estrategia:** construir un núcleo reutilizable (traza, coste, aprobación, microinteracciones) y cambiar el caso de uso para cada empresa, en lugar de hacer tres demos desde cero.
