# Coverage eval — maps

Repos: RocketMap/RocketMap (via `"google.maps.visualization.HeatmapLayer"`), tomchentw/react-google-maps (via `"google.maps.drawing.DrawingManager"`), mapsplugin/cordova-plugin-googlemaps (via `"google.maps.KmlLayer"`), fullstackreact/google-maps-react (via `"google.maps.visualization.HeatmapLayer"`), mysociety/fixmystreet (via `"google.maps.KmlLayer"`)

New hits in this family: 24 (showing seeded random sample of 15, seed=42)

- `tomchentw/react-google-maps:lib/components/visualization/HeatmapLayer.js:79` — Maps JavaScript API Heatmap Layer [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use deck.gl HeatmapLayer or another heatmap library.

```
   76:       google.maps.visualization,
   77:       'Did you include "libraries=visualization" in the URL?'
   78:     )
>> 79:     var heatmapLayer = new google.maps.visualization.HeatmapLayer()
   80:     ;(0, _MapChildHelper.construct)(
   81:       HeatmapLayer.propTypes,
   82:       updaterMap,
```

- `tomchentw/react-google-maps:src/components/KmlLayer.jsx:21` — Maps JavaScript API KmlLayer [breaks]
  Google Maps shut this down on 2026-04-30; calls fail now. Use datasets with data-driven styling, or a KML parser with the Data layer.

```
   18: import { MAP, KML_LAYER } from "../constants"
   19: 
   20: /**
>> 21:  * A wrapper around `google.maps.KmlLayer`
   22:  *
   23:  * @see https://developers.google.com/maps/documentation/javascript/3.exp/reference#KmlLayer
   24:  */
```

- `tomchentw/react-google-maps:types/index.d.ts:189` — Maps JavaScript API Drawing Library [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use Terra Draw or another drawing library.

```
   186:     export interface DrawingManagerProps {
   187:         defaultDrawingMode?: google.maps.drawing.OverlayType
   188:         defaultOptions?: google.maps.drawing.DrawingManagerOptions
>> 189:         drawingMode?: google.maps.drawing.OverlayType
   190:         options?: google.maps.drawing.DrawingManagerOptions
   191: 
   192:         onCircleComplete?(c: google.maps.Circle): void
```

- `tomchentw/react-google-maps:src/macros/KmlLayer.jsx:40` — Maps JavaScript API KmlLayer [breaks]
  Google Maps shut this down on 2026-04-30; calls fail now. Use datasets with data-driven styling, or a KML parser with the Data layer.

```
   37:    */
   38:   constructor(props, context) {
   39:     super(props, context)
>> 40:     const kmlLayer = new google.maps.KmlLayer()
   41:     construct(KmlLayer.propTypes, updaterMap, this.props, kmlLayer)
   42:     kmlLayer.setMap(this.context[MAP])
   43:     this.state = {
```

- `tomchentw/react-google-maps:lib/components/drawing/DrawingManager.js:80` — Maps JavaScript API Drawing Library [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use Terra Draw or another drawing library.

```
   77:       google.maps.drawing,
   78:       'Did you include "libraries=drawing" in the URL?'
   79:     )
>> 80:     var drawingManager = new google.maps.drawing.DrawingManager()
   81:     ;(0, _MapChildHelper.construct)(
   82:       DrawingManager.propTypes,
   83:       updaterMap,
```

- `RocketMap/RocketMap:static/js/statistics.js:458` — Maps JavaScript API Heatmap Layer [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use deck.gl HeatmapLayer or another heatmap library.

```
   455:         if (heatmap) {
   456:             heatmap.setMap(null)
   457:         }
>> 458:         heatmap = new google.maps.visualization.HeatmapLayer({
   459:             data: heatmapPoints,
   460:             map: map,
   461:             radius: 50
```

- `tomchentw/react-google-maps:src/components/visualization/HeatmapLayer.jsx:62` — Maps JavaScript API Heatmap Layer [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use deck.gl HeatmapLayer or another heatmap library.

```
   59:       google.maps.visualization,
   60:       `Did you include "libraries=visualization" in the URL?`
   61:     )
>> 62:     const heatmapLayer = new google.maps.visualization.HeatmapLayer()
   63:     construct(HeatmapLayer.propTypes, updaterMap, this.props, heatmapLayer)
   64:     heatmapLayer.setMap(this.context[MAP])
   65:     this.state = {
```

- `tomchentw/react-google-maps:lib/components/visualization/HeatmapLayer.js:55` — Maps JavaScript API Heatmap Layer [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use deck.gl HeatmapLayer or another heatmap library.

```
   52: }
   53: 
   54: /**
>> 55:  * A wrapper around `google.maps.visualization.HeatmapLayer`
   56:  *
   57:  * @see https://developers.google.com/maps/documentation/javascript/3.exp/reference#HeatmapLayer
   58:  */
```

- `tomchentw/react-google-maps:src/macros/visualization/HeatmapLayer.jsx:22` — Maps JavaScript API Heatmap Layer [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use deck.gl HeatmapLayer or another heatmap library.

```
   19: }`
   20: 
   21: /**
>> 22:  * A wrapper around `google.maps.visualization.HeatmapLayer`
   23:  *
   24:  * @see https://developers.google.com/maps/documentation/javascript/3.exp/reference#HeatmapLayer
   25:  */
```

- `tomchentw/react-google-maps:lib/components/drawing/DrawingManager.js:55` — Maps JavaScript API Drawing Library [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use Terra Draw or another drawing library.

```
   52: }
   53: 
   54: /**
>> 55:  * A wrapper around `google.maps.drawing.DrawingManager`
   56:  *
   57:  * @see https://developers.google.com/maps/documentation/javascript/3.exp/reference#DrawingManager
   58:  */
```

- `tomchentw/react-google-maps:src/macros/KmlLayer.jsx:22` — Maps JavaScript API KmlLayer [breaks]
  Google Maps shut this down on 2026-04-30; calls fail now. Use datasets with data-driven styling, or a KML parser with the Data layer.

```
   19: }`
   20: 
   21: /**
>> 22:  * A wrapper around `google.maps.KmlLayer`
   23:  *
   24:  * @see https://developers.google.com/maps/documentation/javascript/3.exp/reference#KmlLayer
   25:  */
```

- `tomchentw/react-google-maps:src/components/drawing/DrawingManager.jsx:92` — Maps JavaScript API Drawing Library [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use Terra Draw or another drawing library.

```
   89:       google.maps.drawing,
   90:       `Did you include "libraries=drawing" in the URL?`
   91:     )
>> 92:     const drawingManager = new google.maps.drawing.DrawingManager()
   93:     construct(DrawingManager.propTypes, updaterMap, this.props, drawingManager)
   94:     drawingManager.setMap(this.context[MAP])
   95:     this.state = {
```

- `tomchentw/react-google-maps:src/components/visualization/HeatmapLayer.jsx:22` — Maps JavaScript API Heatmap Layer [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use deck.gl HeatmapLayer or another heatmap library.

```
   19: import { MAP, HEATMAP_LAYER } from "../../constants"
   20: 
   21: /**
>> 22:  * A wrapper around `google.maps.visualization.HeatmapLayer`
   23:  *
   24:  * @see https://developers.google.com/maps/documentation/javascript/3.exp/reference#HeatmapLayer
   25:  */
```

- `tomchentw/react-google-maps:types/index.d.ts:187` — Maps JavaScript API Drawing Library [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use Terra Draw or another drawing library.

```
   184:     import { Component } from 'react'
   185: 
   186:     export interface DrawingManagerProps {
>> 187:         defaultDrawingMode?: google.maps.drawing.OverlayType
   188:         defaultOptions?: google.maps.drawing.DrawingManagerOptions
   189:         drawingMode?: google.maps.drawing.OverlayType
   190:         options?: google.maps.drawing.DrawingManagerOptions
```

- `tomchentw/react-google-maps:src/components/drawing/DrawingManager.jsx:22` — Maps JavaScript API Drawing Library [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use Terra Draw or another drawing library.

```
   19: import { MAP, DRAWING_MANAGER } from "../../constants"
   20: 
   21: /**
>> 22:  * A wrapper around `google.maps.drawing.DrawingManager`
   23:  *
   24:  * @see https://developers.google.com/maps/documentation/javascript/3.exp/reference#DrawingManager
   25:  */
```
