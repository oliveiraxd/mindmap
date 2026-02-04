import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { getRectOfNodes, getTransformForBounds } from 'reactflow';

export const downloadPdf = async (nodes, edges) => {
    // We need to query the viewport element from the DOM
    const viewport = document.querySelector('.react-flow__viewport');

    if (!viewport) {
        console.error("React Flow viewport not found");
        return;
    }

    // Calculate the bounds of all nodes to determine the capture area
    // We add a little padding
    const nodesBounds = getRectOfNodes(nodes);
    const imageWidth = nodesBounds.width;
    const imageHeight = nodesBounds.height;
    const transform = getTransformForBounds(
        nodesBounds,
        imageWidth,
        imageHeight,
        0.5,
        2,
    );

    try {
        const dataUrl = await toPng(viewport, {
            backgroundColor: '#ffffff',
            width: imageWidth,
            height: imageHeight,
            pixelRatio: 4, // Increased resolution further
            style: {
                width: imageWidth,
                height: imageHeight,
                transform: `translate(${transform[0]}px, ${transform[1]}px) scale(${transform[2]})`,
            },
        });

        // Create PDF
        // Orientation depends on the aspect ratio
        const orientation = imageWidth > imageHeight ? 'l' : 'p';
        const pdf = new jsPDF(orientation, 'px', [imageWidth, imageHeight]);

        pdf.addImage(dataUrl, 'PNG', 0, 0, imageWidth, imageHeight);
        pdf.save('mindmap.pdf');

        return true;
    } catch (error) {
        console.error("Error generating PDF:", error);
        return false;
    }
};
