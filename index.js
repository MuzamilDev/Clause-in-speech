const API_KEY = "Groq API key"; //Groq API key here
const micBtn = document.getElementById("micBtn"); //Accessing HTML elements 
const Pstatus = document.getElementById("status"); //status text for processing 
const resultDiv = document.getElementById("result");
const coloredText = document.getElementById("coloredText");

let recorder, chunks = [], recording = false; //recorder.. stores mediaobject chunk stores small pieces of recording , //recording false tracks microphone recording or not

micBtn.onclick = async () => { //onlcik event happening
  if (recording) {
    recorder.stop();
    recording = false; //update reording variable 
    micBtn.textContent = "Start Speaking";
    micBtn.classList.remove("Recording"); //class list
    Pstatus.textContent = "Processing";
    return;
  }

  const get_stream = await navigator.mediaDevices.getUserMedia({ audio: true }); //use browser for microphone
  recorder = new MediaRecorder(get_stream);
  chunks = []; //clean reocording can start

  recorder.ondataavailable = e => chunks.push(e.data);
  recorder.onstop = async () => {
    get_stream.getTracks().forEach(f => f.stop());
    const blob = new Blob(chunks, { type: "audio/webm" }); //audio file
    await processSpeech(blob); //processing function
  };

  recorder.start();
  recording = true;
  micBtn.textContent = "Stop";
  micBtn.classList.add("Recording");
  Pstatus.textContent = "Listening";
  resultDiv.hidden = true; //previous screen div hidden
};

async function processSpeech(blob) {
  try {
    Pstatus.textContent = "Converting speech to text";

    const form = new FormData(); //object
    form.append("file", blob, "audio.webm");
    form.append("model", "whisper-large-v3-turbo");
    form.append("language", "en");
    form.append("response_format", "text");

    const sttRes = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${API_KEY}` },
      body: form
    });

    const text = await sttRes.text(); //transcribed text returned by grok
    if (!text.trim()) {
      Pstatus.textContent = "Try again, No speech detected.";
      return;
    }

    Pstatus.textContent = "Finding dependent and Independent clauses";

const prompt = `Analyze this sentence and identify Independent and Dependent clauses.
Wrap them with HTML spans:
- Dependent Clause → <span class="dependent">....</span>
- Independent Clause → <span class="independent">....</span>

Return ONLY the same sentence with these spans. Do not add any extra text or explanation.

Sentence: "${text}"`;

    const TTGAP = await fetch("https://api.groq.com/openai/v1/chat/completions", { //text to groq api
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1 // AI explore 
      })
    });

    const data = await TTGAP.json();
    const coloredSentence = data.choices[0].message.content; //Colored sentence from AI

    coloredText.innerHTML = coloredSentence;
    resultDiv.hidden = false;
    Pstatus.textContent = "Complete and pause for 3 sec...";
  } catch (err) {
    console.error(err);
    Pstatus.textContent = "Error Happened";
  }
}
