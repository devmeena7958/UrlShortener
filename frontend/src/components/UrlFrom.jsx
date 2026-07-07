import { useState } from "react";
import api from "../api/axios";

function UrlForm(){

    const [url,setUrl] = useState("");
    const [expiry,setExpiry] = useState("");
    const [shortUrl,setShortUrl] = useState("");

    const createUrl = async()=>{

        const response = await api.post("/url",{
            originalUrl:url,
            expiryHours: expiry ? Number(expiry) : null
        });

        setShortUrl(response.data.shortUrl);
    };


    return(
        <div>

            <h2>URL Shortener</h2>

            <input
                placeholder="Enter URL"
                value={url}
                onChange={(e)=>setUrl(e.target.value)}
            />


            <input
                placeholder="Expiry Hours"
                value={expiry}
                onChange={(e)=>setExpiry(e.target.value)}
            />


            <button onClick={createUrl}>
                Generate
            </button>


            {
                shortUrl &&
                <p>
                    Short URL:
                    <a href={shortUrl}>
                        {shortUrl}
                    </a>
                </p>
            }

        </div>
    )
}

export default UrlForm;