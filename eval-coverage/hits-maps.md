# Coverage eval — maps

Repos: RocketMap/RocketMap (via `"google.maps.visualization.HeatmapLayer"`), tomchentw/react-google-maps (via `"google.maps.drawing.DrawingManager"`), mapsplugin/cordova-plugin-googlemaps (via `"google.maps.KmlLayer"`), fullstackreact/google-maps-react (via `"google.maps.visualization.HeatmapLayer"`), mysociety/fixmystreet (via `"google.maps.KmlLayer"`)

New hits in this family: 12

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

- `tomchentw/react-google-maps:lib/components/KmlLayer.js:80` — Maps JavaScript API KmlLayer [breaks]
  Google Maps shut this down on 2026-04-30; calls fail now. Use datasets with data-driven styling, or a KML parser with the Data layer.

```
   77:       )
   78:     )
   79: 
>> 80:     var kmlLayer = new google.maps.KmlLayer()
   81:     ;(0, _MapChildHelper.construct)(
   82:       KmlLayer.propTypes,
   83:       updaterMap,
```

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

- `tomchentw/react-google-maps:src/components/KmlLayer.jsx:82` — Maps JavaScript API KmlLayer [breaks]
  Google Maps shut this down on 2026-04-30; calls fail now. Use datasets with data-driven styling, or a KML parser with the Data layer.

```
   79:    */
   80:   constructor(props, context) {
   81:     super(props, context)
>> 82:     const kmlLayer = new google.maps.KmlLayer()
   83:     construct(KmlLayer.propTypes, updaterMap, this.props, kmlLayer)
   84:     kmlLayer.setMap(this.context[MAP])
   85:     this.state = {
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

- `tomchentw/react-google-maps:src/macros/drawing/DrawingManager.jsx:50` — Maps JavaScript API Drawing Library [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use Terra Draw or another drawing library.

```
   47:       google.maps.drawing,
   48:       `Did you include "libraries=drawing" in the URL?`
   49:     )
>> 50:     const drawingManager = new google.maps.drawing.DrawingManager()
   51:     construct(DrawingManager.propTypes, updaterMap, this.props, drawingManager)
   52:     drawingManager.setMap(this.context[MAP])
   53:     this.state = {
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

- `tomchentw/react-google-maps:src/macros/visualization/HeatmapLayer.jsx:44` — Maps JavaScript API Heatmap Layer [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use deck.gl HeatmapLayer or another heatmap library.

```
   41:       google.maps.visualization,
   42:       `Did you include "libraries=visualization" in the URL?`
   43:     )
>> 44:     const heatmapLayer = new google.maps.visualization.HeatmapLayer()
   45:     construct(HeatmapLayer.propTypes, updaterMap, this.props, heatmapLayer)
   46:     heatmapLayer.setMap(this.context[MAP])
   47:     this.state = {
```

- `fullstackreact/google-maps-react:src/components/HeatMap.js:73` — Maps JavaScript API Heatmap Layer [breaks]
  Google Maps shut this down on 2026-05-31; calls fail now. Use deck.gl HeatmapLayer or another heatmap library.

```
   70:       ...props
   71:     };
   72: 
>> 73:     this.heatMap = new google.maps.visualization.HeatmapLayer(pref);
   74: 
   75:     this.heatMap.set('radius', radius === undefined ? 20 : radius);
   76: 
```

- `mysociety/fixmystreet:web/js/map-google.js:184` — Maps JavaScript API KmlLayer [breaks]
  Google Maps shut this down on 2026-04-30; calls fail now. Use datasets with data-driven styling, or a KML parser with the Data layer.

```
   181:                 if ( fixmystreet.area.length == 1 ) {
   182:                     args.preserveViewport = false;
   183:                 }
>> 184:                 var a = new google.maps.KmlLayer(args);
   185:                 a.setMap(fixmystreet.map);
   186:             }
   187:         }
```
