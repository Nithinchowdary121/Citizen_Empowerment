// Small smoke test for survey->response->feedback flow
// Usage: node scripts/testSurveyFlow.js
// Requires server running at http://localhost:3000 and Node 18+ (or install node-fetch)

const API = process.env.API || 'http://localhost:3000';

async function getFetch(){
  if (typeof fetch !== 'undefined') return fetch;
  try{
    const mod = await import('node-fetch');
    return mod.default;
  }catch(e){
    console.error('Global fetch not found and node-fetch not installed. Install with `npm i node-fetch` in server directory or use Node 18+.');
    process.exit(2);
  }
}

(async function main(){
  const fetch = await getFetch();
  try{
    console.log('Creating test survey...');
    const surveyPayload = {
      title: 'TEST: Automation Survey',
      description: 'Temporary survey created by smoke test',
      questions: [
        { text: 'Test question 1', type: 'text' },
        { text: 'Rate testing experience', type: 'rating' }
      ]
    };

    const createRes = await fetch(API + '/api/surveys', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-role': 'admin' // satisfy the adminOnly middleware
      },
      body: JSON.stringify(surveyPayload)
    });

    if (!createRes.ok){
      const body = await createRes.text();
      throw new Error('Failed creating survey: ' + createRes.status + ' ' + body);
    }

    const created = await createRes.json();
    console.log('Created survey id:', created._id);

    console.log('Submitting a response...');
    const respPayload = {
      userEmail: 'tester@example.com',
      answers: [
        { questionIndex: 0, answer: 'This is an automated answer' },
        { questionIndex: 1, answer: '5' }
      ]
    };

    const submitRes = await fetch(API + `/api/surveys/${created._id}/responses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(respPayload)
    });
    if (!submitRes.ok){
      const body = await submitRes.text();
      throw new Error('Failed submitting response: ' + submitRes.status + ' ' + body);
    }
    const submitted = await submitRes.json();
    console.log('Response saved id:', submitted._id);

    console.log('Checking feedback list for survey response...');
    const fbRes = await fetch(API + '/api/feedback');
    if (!fbRes.ok) throw new Error('Failed fetching feedback: ' + fbRes.status);
    const all = await fbRes.json();
    const found = all.find(f => f.title && f.title.includes(created.title));
    if(found){
      console.log('SUCCESS: Found feedback item for survey response. Feedback id:', found._id);
      process.exit(0);
    }else{
      console.error('FAIL: No feedback item found for survey response.');
      process.exit(3);
    }

  }catch(err){
    console.error('Error in smoke test:', err);
    process.exit(1);
  }
})();
