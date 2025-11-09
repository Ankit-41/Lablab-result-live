const fs = require('fs');

// Configuration
const inputFilePath = 'extracted-submissions.json';
const outputFilePath = 'submissions-with-reviews.json';
const apiBaseUrl = 'https://lablab.ai/api/v3/review/getReviewsBySubmissionId';

// Headers for the API request
const headers = {
    "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "accept-language": "en-US,en;q=0.7",
    "cache-control": "max-age=0",
    "if-none-match": "\"ym3gsmq4enxl\"",
    "priority": "u=0, i",
    "sec-ch-ua": "\"Chromium\";v=\"142\", \"Brave\";v=\"142\", \"Not_A Brand\";v=\"99\"",
    "sec-ch-ua-mobile": "?1",
    "sec-ch-ua-platform": "\"Android\"",
    "sec-fetch-dest": "document",
    "sec-fetch-mode": "navigate",
    "sec-fetch-site": "none",
    "sec-fetch-user": "?1",
    "sec-gpc": "1",
    "upgrade-insecure-requests": "1",
    "cookie": "_fbp=fb.1.1760824552410.412550392; __Secure-next-auth.session-token=13a4440c-1f25-4bb4-ae2e-cdbce59d9c62; __Host-next-auth.csrf-token=405234567fbda43abc9c38e3da9b583666796feb0cf142c73db4433e92e19f15%7C452fa7840619436fe46866a3e486669b5be39a828a157480b6c261ae0bd86d0e; __Secure-next-auth.callback-url=https%3A%2F%2Flablab.ai; builderSessionId=f78d87ca052f4783adda7a2e0d080d72; ph_phc_Pw0RKN72vszKL0PUfICOslhGLGDxefRyC13lxt7HJgX_posthog=%7B%22distinct_id%22%3A%22cm48bketm001amn1u9r0meanr%22%2C%22%24sesid%22%3A%5B1762683031060%2C%22019a6804-d433-770b-af9d-538002c0e511%22%2C1762681738283%5D%2C%22%24epp%22%3Atrue%2C%22%24initial_person_info%22%3A%7B%22r%22%3A%22https%3A%2F%2Flablab.ai%2Fevent%2Fai-agents-arc-usdc%3Futm_medium%3Dwebsitebanner%26utm_source%3Dbanner%26utm_campaign%3Dai_agents_on_arc%22%2C%22u%22%3A%22https%3A%2F%2Flablab.ai%2F%22%7D%7D"
};

// Helper function to make HTTP request using native fetch
async function fetchReviews(submissionId) {
    try {
        const url = `${apiBaseUrl}?submissionId=${submissionId}`;
        
        const response = await fetch(url, {
            method: 'GET',
            headers: headers
        });

        if (!response.ok) {
            console.warn(`Warning: Status ${response.status} for submissionId ${submissionId}`);
            return [];
        }

        const data = await response.json();
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error(`Error fetching reviews for submissionId ${submissionId}:`, error.message);
        return []; // Return empty array on error
    }
}

// Helper function to extract required fields from review
function extractReviewFields(review) {
    return {
        review: review.review || null,
        applicationOfTech: review.applicationOfTech || null,
        presentation: review.presentation || null,
        businessValue: review.businessValue || null,
        originality: review.originality || null,
        name: review.user?.name || null
    };
}

// Helper function to delay execution
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Main function
async function main() {
    try {
        // Read the extracted submissions file
        console.log('Reading extracted-submissions.json...');
        const rawData = fs.readFileSync(inputFilePath, 'utf8');
        const submissions = JSON.parse(rawData);
        
        console.log(`Found ${submissions.length} submissions`);
        console.log('Fetching reviews for each submission...\n');

        // Process each submission
        const submissionsWithReviews = [];
        
        for (let i = 0; i < submissions.length; i++) {
            const submission = submissions[i];
            const submissionId = submission.submissionId;
            
            if (!submissionId) {
                console.log(`[${i + 1}/${submissions.length}] Skipping submission at index ${submission.index} - no submissionId`);
                submissionsWithReviews.push({
                    ...submission,
                    reviews: []
                });
                continue;
            }

            console.log(`[${i + 1}/${submissions.length}] Fetching reviews for: ${submission.title} (${submissionId})`);
            
            // Fetch reviews
            const reviews = await fetchReviews(submissionId);
            
            // Extract required fields from each review
            const extractedReviews = reviews.map(extractReviewFields);
            
            // Add reviews to submission
            submissionsWithReviews.push({
                ...submission,
                reviews: extractedReviews
            });
            
            // Add a small delay to avoid overwhelming the server
            // Adjust delay (in milliseconds) as needed
            if (i < submissions.length - 1) {
                await delay(500); // 500ms delay between requests
            }
            
            console.log(`  → Found ${extractedReviews.length} reviews`);
        }

        // Save to output file
        console.log('\nSaving results to', outputFilePath);
        fs.writeFileSync(outputFilePath, JSON.stringify(submissionsWithReviews, null, 2));
        
        console.log('\n✅ Complete!');
        console.log(`Total submissions processed: ${submissionsWithReviews.length}`);
        
        // Print summary
        const totalReviews = submissionsWithReviews.reduce((sum, sub) => sum + sub.reviews.length, 0);
        console.log(`Total reviews fetched: ${totalReviews}`);
        
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

// Run the script
main();

