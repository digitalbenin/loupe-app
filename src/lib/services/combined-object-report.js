import {
	getProjectObjectReportBatch,
	listProjectObjectReportIds
} from '$lib/db/queries/project-queries.js';

const BATCH_SIZE = 10;

export async function generateCombinedObjectReport(projectId, { signal, onProgress }) {
	signal.throwIfAborted();
	const ids = await listProjectObjectReportIds(projectId);
	signal.throwIfAborted();

	const total = ids.length;
	if (total === 0) throw new Error('This project has no objects to export.');

	const worker = new Worker(new URL('./combined-object-report.worker.js', import.meta.url), {
		type: 'module'
	});
	let onAbort;

	try {
		return await new Promise((resolve, reject) => {
			onAbort = () => reject(signal.reason);
			signal.addEventListener('abort', onAbort, { once: true });

			let offset = 0;
			async function sendNextBatch() {
				if (offset === total) {
					onProgress({ stage: 'finalizing', completed: total, total });
					worker.postMessage({ type: 'finalize' });
					return;
				}

				const batchIds = ids.slice(offset, offset + BATCH_SIZE);
				const objects = await getProjectObjectReportBatch(projectId, batchIds);
				signal.throwIfAborted();
				offset += batchIds.length;
				worker.postMessage({ type: 'render', objects });
			}

			worker.onmessage = ({ data }) => {
				switch (data.type) {
					case 'progress':
						onProgress({ stage: 'rendering', completed: data.completed, total });
						break;
					case 'batch-complete':
						sendNextBatch().catch(reject);
						break;
					case 'finished':
						resolve(data.file);
						break;
					case 'error':
						reject(new Error(data.message || 'Could not generate the PDF.'));
						break;
				}
			};
			worker.onerror = () => reject(new Error('Could not generate the PDF.'));
			worker.onmessageerror = () => reject(new Error('Could not read the generated PDF.'));

			onProgress({ stage: 'rendering', completed: 0, total });
			sendNextBatch().catch(reject);
		});
	} finally {
		signal.removeEventListener('abort', onAbort);
		worker.terminate();
	}
}
