const fs = require('fs');
const path = require('path');

// Configuration
const inputFilePath = 'sample.json';

try {
    // Read the JSON file
    const rawData = fs.readFileSync(inputFilePath, 'utf8');
    const data = JSON.parse(rawData);
    
    // Extract submissions array
    const submissions = data.submissions || [];
    
    // Map each submission to extract required fields
    const results = submissions.map((submission, index) => {
        // Get title from top level
        const title = submission.title || null;
        
        // Get submissionId from techIn array (first entry)
        // techIn is an array, and each entry has a submissionId field
        let submissionId = null;
        if (submission.techIn && Array.isArray(submission.techIn) && submission.techIn.length > 0) {
            submissionId = submission.techIn[0].submissionId || null;
        }
        
        return {
            index: index,
            submissionId: submissionId,
            title: title
        };
    });
    
    // Display results
    console.log('Extracted Submissions Data:');
    console.log('='.repeat(80));
    console.log(JSON.stringify(results, null, 2));
    
    // Optionally save to a file
    const outputFilePath = 'extracted-submissions.json';
    fs.writeFileSync(outputFilePath, JSON.stringify(results, null, 2));
    console.log(`\nResults saved to ${outputFilePath}`);
    console.log(`Total submissions: ${results.length}`);
    
} catch (error) {
    console.error('Error processing file:', error.message);
    process.exit(1);
}

