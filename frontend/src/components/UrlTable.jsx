import {useEffect,useState} from "react";
import api from "../api/axios";


function UrlTable(){

    const [urls,setUrls]=useState([]);


    useEffect(()=>{

        api.get("/get-all-urls")
            .then(res=>{
                setUrls(res.data)
            })

    },[])



    return(
        <table>

            <thead>
            <tr>
                <th>Original</th>
                <th>Short</th>
                <th>Clicks</th>
            </tr>
            </thead>


            <tbody>

            {
                urls.map(url=>(

                    <tr key={url.shortUrl}>

                        <td>{url.originalUrl}</td>

                        <td>
                            <a href={url.shortUrl}>
                                {url.shortUrl}
                            </a>
                        </td>

                        <td>{url.clickCount}</td>

                    </tr>

                ))
            }

            </tbody>

        </table>
    )

}

export default UrlTable;