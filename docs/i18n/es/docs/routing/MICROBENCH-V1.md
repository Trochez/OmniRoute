---
title: "OmniRoute MicroBench V1"
---

# OmniRoute MicroBench V1

## Alcance

La CLI offline usa datos simulados. Las ejecuciones administradas requieren autenticación y autorización de inferencias.

## Perfiles

| Perfil | Tokens objetivo/modelo | Ejercicios objetivo | Anidado en |
|---|---:|---:|---|
| nano | 1000 | 12 | micro |
| micro | 3500 | 42 | standard |
| standard | 10000 | 100 | extended |
| extended | 30000 | 300 | - |

Los objetivos no autorizan gasto ni garantizan que cada ejercicio se ejecute.

## Pesos, umbrales y muestreo

```json
{
  "weights": {
    "power": 0.3,
    "consistency": 0.2,
    "responseQuality": 0.2,
    "hallucinationAbsence": 0.15,
    "responseSpeed": 0.15
  },
  "thresholdVersion": "v1-2026-12",
  "thresholds": {
    "ttftMs": 500,
    "outputTokensPerSec": 20,
    "totalLatencyMs": 10000
  },
  "adaptive": {
    "initialSamples": 3,
    "maxAdditionalSamples": 7,
    "confidence": 0.95,
    "stopWidth": 0.29
  }
}
```

## Contratos

Se distinguen resultados semanticos, transporte y reporte de uso. Sin evidencia suficiente, el composite puede ser nulo. El muestreo utiliza observaciones aportadas, sin duplicarlas para aparentar evidencia.

El presupuesto debe ser finito y no negativo; cero bloquea reservas. Identidad desconocida y precios ausentes o invalidos se rechazan. Los precios de prueba son fixtures, no tarifas de mercado. La reserva debe corresponder al proveedor/modelo elegido. authorizeAndRecordReservation comprueba limites acumulados antes de registrar; un sobreconsumo liquidado bloquea nuevas autorizaciones.

## Ejecucion offline

```sh
node --import tsx scripts/benchmarks/run-microbench.mjs --offline-fixture --out-dir NEW_DIRECTORY
```

NEW_DIRECTORY debe ser una carpeta inexistente bajo un directorio existente. El CLI rechaza la ejecucion sin argumentos, modos no soportados y la sobrescritura. Genera fixture-export.json, fixture-checkpoint.json y runtime-contract.json. Las respuestas, el uso y los tiempos son simulados. Los archivos JSON no demuestran reanudacion operativa.

## Validacion

```sh
node --import tsx --test tests/unit/microbench/*.test.ts
```

El criterio local es aprobar toda la suite, alcanzar al menos 60% en sentencias, lineas, funciones y ramas, y superar lint, TypeScript e integridad Git del alcance. Build global, lint global, ejecucion con proveedores e integracion con el router requieren evidencia separada.

## Ejecuciones administradas

Abre Modelos → MicroBench. Elige entre uno y veinte pares distintos de proveedor y modelo, perfil, semilla, límites totales de USD y tokens y, opcionalmente, SSE. Preparar el plan no consume saldo. Revisa el plan guardado antes de autorizar inferencias. La detención se aplica al terminar la solicitud activa. El historial permite reanudar, comparar, ordenar y exportar JSON. El catálogo muestra USD por millón de tokens. Una tarifa registrada no garantiza disponibilidad.

La CLI usa la API de gestión local. Configura OMNIROUTE_API_KEY de forma privada con permisos de gestión y API_PORT si el puerto difiere de 20128. Copia los objetos exactos del catálogo en un plan con los campos `targets`, `seed`, `profile`, `tokenBudget`, `budgetUsd` y `stream`. Ambos límites deben ser positivos.

```sh
node scripts/benchmarks/microbench.mjs list
node scripts/benchmarks/microbench.mjs create PLAN.json
node scripts/benchmarks/microbench.mjs show ID
node scripts/benchmarks/microbench.mjs resume ID --allow-inference
node scripts/benchmarks/microbench.mjs pause ID
```

Solo resume inicia solicitudes de pago. Ctrl+C detiene el ciclo al terminar el paso actual. Pause requiere el estado ready. Protege las exportaciones y el directorio de datos, que guarda respuestas e identificadores de conexión. Cada paso reserva 256 tokens con un máximo de 64 de salida. La estimación excluye recargos específicos. El consumo puede superar la reserva. Si faltan datos de consumo o costo, cambia el precio, falla la identidad o se excede la reserva, se bloquean los siguientes envíos. Concilia manualmente las ejecuciones pending o blocked antes de iniciar otra. Evita repetir solicitudes de resultado incierto.

El adaptador usa OpenAI Chat Completions, conexiones compatibles y NVIDIA con clave API sujetos a validación del ejecutor nativo. Las pruebas NVIDIA exigen el endpoint oficial exacto. El transporte JSON personalizado queda excluido del despacho estricto. Fija conexión y modelo y rechaza discrepancias. DATA_DIR/microbench-v1 requiere un sistema de archivos local con enlaces físicos. Se conservan los dos estados recientes y marcadores vacíos anteriores para impedir repeticiones. Haz una copia antes de tareas de mantenimiento.

Tres resultados binarios unánimes permiten finalizar antes. Si difieren se admiten hasta diez observaciones por ejercicio dentro del presupuesto. Los límites de Wilson describen el acierto observado. El muestreo adaptativo y las repeticiones impiden garantizar cobertura secuencial. Compara ejecuciones de igual perfil, semilla, modo y composición de muestras. El indicador global usa las reglas del núcleo. Puntos/USD divide el indicador global por el costo medido total, por lo que conviene comparar tamaños similares. Los datos ausentes quedan sin valor. La tasa de generación se aproxima entre el primer y último fragmentos de contenido. La latencia incluye la lectura de la respuesta desde el despacho.

## Pruebas de integración

```sh
node --import tsx --test tests/integration/microbench-router.test.ts tests/integration/microbench-interfaces.test.mjs
```

Estas pruebas simulan el transporte y el DOM. El piloto real requiere autorización de gasto independiente.
