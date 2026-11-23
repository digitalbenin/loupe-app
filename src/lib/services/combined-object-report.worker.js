import {
	createObjectReportDocument,
	drawObjectReport,
	resolveCombinedReportImage,
	sortLinkedEventsChronologically
} from './object-report.js';

let report;
let completed = 0;

self.onmessage = async ({ data }) => {
	try {
		if (data.type === 'finalize') {
			const file = report.doc.output('blob');
			if (!file?.size) throw new Error('Could not write the PDF file.');
			self.postMessage({ type: 'finished', file });
			return;
		}

		report ??= await createObjectReportDocument();
		for (const { record, ownerName, linkedEvents } of data.objects) {
			const image = await resolveCombinedReportImage(record);
			if (completed) report.doc.addPage();
			drawObjectReport(report, {
				record,
				ownerName,
				image,
				linkedEvents: sortLinkedEventsChronologically(linkedEvents)
			});
			self.postMessage({ type: 'progress', completed: ++completed });
		}

		self.postMessage({ type: 'batch-complete' });
	} catch (error) {
		self.postMessage({ type: 'error', message: error.message });
	}
};
