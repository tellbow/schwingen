import { context, metrics, propagation, trace } from '@opentelemetry/api';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import {
	CompositePropagator,
	W3CBaggagePropagator,
	W3CTraceContextPropagator
} from '@opentelemetry/core';
import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { detectResources, envDetector, resourceFromAttributes } from '@opentelemetry/resources';
import { MeterProvider } from '@opentelemetry/sdk-metrics';
import { BatchSpanProcessor, TracerProvider } from '@opentelemetry/sdk-trace';
import { ATTR_SERVICE_NAME } from '@opentelemetry/semantic-conventions';

const env = process.env;
const enabled = env.OTEL_SDK_DISABLED !== 'true';
const tracing =
	enabled && !!(env.OTEL_EXPORTER_OTLP_ENDPOINT || env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT);
const metricsPort = Number(env.METRICS_PORT) || 0;

const resource = resourceFromAttributes({ [ATTR_SERVICE_NAME]: 'schwingen-frontend' }).merge(
	detectResources({ detectors: [envDetector] })
);
const shutdowns: (() => Promise<void>)[] = [];

if (tracing) {
	const traces = new TracerProvider({
		resource,
		spanProcessors: [new BatchSpanProcessor({ exporter: new OTLPTraceExporter() })]
	});
	context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
	propagation.setGlobalPropagator(
		new CompositePropagator({
			propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator()]
		})
	);
	trace.setGlobalTracerProvider(traces);
	shutdowns.push(() => traces.shutdown());
}

if (enabled && metricsPort) {
	const meters = new MeterProvider({
		resource,
		readers: [new PrometheusExporter({ host: '0.0.0.0', port: metricsPort })]
	});
	metrics.setGlobalMeterProvider(meters);
	shutdowns.push(() => meters.shutdown());
}

process.on('sveltekit:shutdown', () => {
	void Promise.all(shutdowns.map((shutdown) => shutdown()));
});
