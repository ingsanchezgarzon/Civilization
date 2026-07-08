# Economic Evolution: The Supply Chain Game of Life
## Documento de Arquitectura de Software y Diseño de Juego (GDD)

### 1. Concepto Core
El juego es una simulación de estrategia y evolución económica sobre una cuadrícula 2D (Grid). Combina la simplicidad visual de autómatas celulares con la complejidad de sistemas multi-agente. El objetivo es observar o guiar el desarrollo de una civilización a través de la optimización de sus cadenas de suministro y decisiones de gestión de proyectos.

### 2. Entidades de la Cuadrícula (Nodos)
Cada celda en la cuadrícula puede contener uno de los siguientes elementos:
* **Vacío / Terreno:** Espacio transitable o bloqueado.
* **Recurso Base (Naturaleza):** Bosques, minas, ríos.
* **Trabajador (Agente):** Entidad móvil que extrae, transporta o transforma recursos.
* **Nodo de Producción:** Taller, granja o fábrica que toma un Input y genera un Output.
* **Nodo de Almacenamiento/Distribución:** Mercados, bodegas o puertos.
* **Nodo de Consumo (Población):** Ciudades o asentamientos que demandan recursos procesados para crecer.

### 3. Progresión de Eras (Niveles de Complejidad)
El juego se divide en 4 niveles principales que dictan las reglas del motor económico:

* **Era Antigua (Nivel Tutorial):**
    * *Complejidad:* Cadena de suministro simple (1-a-1). Extracción -> Consumo.
    * *Objetivo:* Aprender a colocar trabajadores y conectar recursos a los asentamientos.
* **Era Media (Feudalismo y Centralización):**
    * *Complejidad:* Cadenas 1-a-N. Introducción de nodos de almacenamiento y especialización de gremios. 
    * *Objetivo:* Gestionar inventarios, crear rutas de comercio rudimentarias y lidiar con la oferta/demanda local.
* **Era Moderna (Revolución Industrial):**
    * *Complejidad:* Producción masiva, cadenas N-a-N. Transporte rápido (trenes/vehículos), manufactura de múltiples etapas (Ej: Hierro + Carbón = Acero).
    * *Objetivo:* Evitar cuellos de botella (bottlenecks), escalar la producción y gestionar el retorno de inversión (ROI) en infraestructura pesada.
* **Era Contemporánea (Globalización):**
    * *Complejidad:* Redes de suministro globales e hiperconectadas. Alto valor añadido, disrupciones aleatorias, y necesidad de resiliencia.
    * *Objetivo:* Optimizar redes logísticas complejas, aplicar just-in-time, y mantener la sostenibilidad.

### 4. Modos de Juego e Interacción Humano-IA
El motor debe permitir una transición fluida entre tres modos de operación:
1.  **Modo Manual (Humano):** El jugador actúa como el "Project Manager / Supply Chain Director". Coloca edificios, traza rutas y asigna trabajadores manualmente.
2.  **Modo Agentico (Autoplay/Evolutivo):** Un algoritmo evolutivo o de aprendizaje por refuerzo toma el control. La IA evalúa la demanda, construye nodos y optimiza rutas a lo largo de "Generaciones". Los agentes que fracasan mueren, las cadenas ineficientes quiebran. El jugador solo observa.
3.  **Modo Híbrido:** El jugador establece una estrategia inicial (ej. ubica las ciudades y las fábricas clave), hace clic en "Simular 50 Generaciones", la IA optimiza el transporte y los trabajadores, y luego el jugador recupera el control para analizar los resultados o avanzar de Era.

### 5. Algoritmos Evolutivos
* **Fitness Function (Función de Aptitud):** Se medirá por el valor total entregado a la población, la reducción del tiempo de ciclo (cycle time), y la rentabilidad (revenue - cost).
* **Mutación:** Durante el Modo Agentico, la IA intentará mutar las rutas de transporte, cambiar el tipo de bien producido o reubicar almacenes. Las mutaciones exitosas se conservan en la siguiente iteración de la matriz.

### 6. Sistema de Telemetría y Logging (Data Output)
El componente más crítico. El juego debe emitir un registro (log) estructurado de todas las transacciones y decisiones para alimentar bases de datos simuladas.
* **Logs de Project Management:** * `[TICK 450] DECISIÓN: Construcción de Fábrica.` 
    * `MÉTRICAS:` Costo Inicial, Tiempo estimado de recuperación (Payback Period), Asignación de recursos.
* **Logs de Supply Chain:** * `[TICK 452] EVENTO: Transporte completado.`
    * `MÉTRICAS:` Lead time, Niveles de inventario en el Nodo A vs Nodo B, Utilización de capacidad (Capacity Utilization), Efecto Látigo (Bullwhip effect) medido en la varianza de la demanda.
* **Formato:** La interfaz debe mostrar un panel lateral con estos logs en tiempo real y permitir su exportación en formato JSON para análisis de datos posterior.