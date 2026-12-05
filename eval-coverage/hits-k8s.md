# Coverage eval — k8s

Repos: mpromonet/webrtc-streamer (via `"apiVersion: extensions/v1beta1" "kind: Ingress" language:YAML`), motiv-labs/janus (via `"apiVersion: policy/v1beta1" language:YAML`), GoogleCloudPlatform/professional-services (via `"apiVersion: batch/v1beta1" language:YAML`), boz/kail (via `"apiVersion: extensions/v1beta1" "kind: Ingress" language:YAML`), jpetazzo/container.training (via `"apiVersion: policy/v1beta1" language:YAML`)

New hits in this family: 29 (showing seeded random sample of 15, seed=42)

- `jpetazzo/container.training:k8s/eck-operator.yaml:1` — apiextensions.k8s.io/v1beta1 CustomResourceDefinition [eol]
  apiextensions.k8s.io/v1beta1 CustomResourceDefinition is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use apiextensions.k8s.io/v1.

```
>> 1: apiVersion: apiextensions.k8s.io/v1beta1
   2: kind: CustomResourceDefinition
   3: metadata:
   4:   creationTimestamp: null
```

- `jpetazzo/container.training:k8s/portworx.yaml:734` — apiextensions.k8s.io/v1beta1 CustomResourceDefinition [eol]
  apiextensions.k8s.io/v1beta1 CustomResourceDefinition is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use apiextensions.k8s.io/v1.

```
   731:   conditions: []
   732:   storedVersions: []
   733: ---
>> 734: apiVersion: apiextensions.k8s.io/v1beta1
   735: kind: CustomResourceDefinition
   736: metadata:
   737:   annotations:
```

- `GoogleCloudPlatform/professional-services:examples/anthos-cicd-with-gitlab/src/acm/setup/config-management-operator.yaml:15` — apiextensions.k8s.io/v1beta1 CustomResourceDefinition [eol]
  apiextensions.k8s.io/v1beta1 CustomResourceDefinition is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use apiextensions.k8s.io/v1.

```
   12: # See the License for the specific language governing permissions and
   13: # limitations under the License.
   14: 
>> 15: apiVersion: apiextensions.k8s.io/v1beta1
   16: kind: CustomResourceDefinition
   17: metadata:
   18:   creationTimestamp: null
```

- `boz/kail:_example/prod.yml:7` — apps/v1beta2 Deployment [eol]
  apps/v1beta2 Deployment is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
   4: metadata:
   5:   name: prod
   6: ---
>> 7: apiVersion: apps/v1beta2
   8: kind: Deployment
   9: metadata:
   10:   namespace: prod
```

- `motiv-labs/janus:janus/templates/ingress.yaml:3` — extensions/v1beta1 Ingress [eol]
  extensions/v1beta1 Ingress is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use networking.k8s.io/v1.

```
   1: {{- if .Values.ingress.enabled -}}
   2: {{- $fullName := include "janus.fullname" ( dict "Values" .Values "Chart" .Chart "Release" .Release "name" .Values.ingress.name ) -}}
>> 3: apiVersion: extensions/v1beta1
   4: kind: Ingress
   5: metadata:
   6:   name: {{ $fullName }}
```

- `jpetazzo/container.training:k8s/eck-operator.yaml:1140` — apiextensions.k8s.io/v1beta1 CustomResourceDefinition [eol]
  apiextensions.k8s.io/v1beta1 CustomResourceDefinition is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use apiextensions.k8s.io/v1.

```
   1137:   conditions: []
   1138:   storedVersions: []
   1139: ---
>> 1140: apiVersion: apiextensions.k8s.io/v1beta1
   1141: kind: CustomResourceDefinition
   1142: metadata:
   1143:   creationTimestamp: null
```

- `jpetazzo/container.training:k8s/pizza-1.yaml:1` — apiextensions.k8s.io/v1beta1 CustomResourceDefinition [eol]
  apiextensions.k8s.io/v1beta1 CustomResourceDefinition is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use apiextensions.k8s.io/v1.

```
>> 1: apiVersion: apiextensions.k8s.io/v1beta1
   2: kind: CustomResourceDefinition
   3: metadata:
   4:   name: pizzas.container.training
```

- `boz/kail:_example/test.yml:49` — extensions/v1beta1 ReplicaSet [eol]
  extensions/v1beta1 ReplicaSet is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
   46:       port: 4200
   47:       targetPort: http
   48: ---
>> 49: apiVersion: extensions/v1beta1
   50: kind: ReplicaSet
   51: metadata:
   52:   namespace: test
```

- `boz/kail:_example/test.yml:82` — extensions/v1beta1 Ingress [eol]
  extensions/v1beta1 Ingress is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use networking.k8s.io/v1.

```
   79:         - "-c"
   80:         - i=0; while true; do echo "creating user $1 thumbnail..."; sleep 2; i=$((i + 1)); done
   81: ---
>> 82: apiVersion: extensions/v1beta1
   83: kind: Ingress
   84: metadata:
   85:   namespace: test
```

- `jpetazzo/container.training:k8s/portworx.yaml:1752` — storage.k8s.io/v1beta1 StorageClass [eol]
  storage.k8s.io/v1beta1 StorageClass is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use storage.k8s.io/v1.

```
   1749: # That one is an extra.
   1750: # Create a default Storage Class to simplify Portworx setup.
   1751: kind: StorageClass
>> 1752: apiVersion: storage.k8s.io/v1beta1
   1753: metadata:
   1754:   name: portworx-replicated
   1755:   annotations:
```

- `mpromonet/webrtc-streamer:deploy.yaml:38` — extensions/v1beta1 Ingress [eol]
  extensions/v1beta1 Ingress is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use networking.k8s.io/v1.

```
   35:     - name: web
   36:       port: 8000
   37: ---
>> 38: apiVersion: extensions/v1beta1
   39: kind: Ingress
   40: metadata:
   41:   labels:
```

- `jpetazzo/container.training:k8s/portworx.yaml:650` — apiextensions.k8s.io/v1beta1 CustomResourceDefinition [eol]
  apiextensions.k8s.io/v1beta1 CustomResourceDefinition is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use apiextensions.k8s.io/v1.

```
   647:             path: /var/lib/kubelet/plugins/pxd.portworx.com
   648:             type: DirectoryOrCreate
   649: ---
>> 650: apiVersion: apiextensions.k8s.io/v1beta1
   651: kind: CustomResourceDefinition
   652: metadata:
   653:   annotations:
```

- `boz/kail:_example/stress.yml:7` — apps/v1beta1 Deployment [eol]
  apps/v1beta1 Deployment is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
   4: metadata:
   5:   name: stress
   6: ---
>> 7: apiVersion: apps/v1beta1
   8: kind: Deployment
   9: metadata:
   10:   namespace: stress
```

- `boz/kail:_example/prod.yml:93` — extensions/v1beta1 Ingress [eol]
  extensions/v1beta1 Ingress is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use networking.k8s.io/v1.

```
   90:         - "-c"
   91:         - i=0; while true; do echo "creating user $1 thumbnail..."; sleep 2; i=$((i + 1)); done
   92: ---
>> 93: apiVersion: extensions/v1beta1
   94: kind: Ingress
   95: metadata:
   96:   namespace: prod
```

- `motiv-labs/janus:janus/templates/pdb.yaml:1` — policy/v1beta1 PodDisruptionBudget [eol]
  policy/v1beta1 PodDisruptionBudget is not served since Kubernetes v1.25 (released 2022-08-23); applying it fails on any cluster at v1.25 or later. Use policy/v1.

```
>> 1: apiVersion: policy/v1beta1
   2: kind: PodDisruptionBudget
   3: metadata:
   4:   name: {{ include "janus.fullname" . }}
```

## Found incidentally (in java repos)

- `yacy/yacy_search_server:charts/yacy/templates/ingress.yaml:14` — extensions/v1beta1 Ingress [eol]
  extensions/v1beta1 Ingress is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use networking.k8s.io/v1.

```
   11: {{- else if semverCompare ">=1.14-0" .Capabilities.KubeVersion.GitVersion -}}
   12: apiVersion: networking.k8s.io/v1beta1
   13: {{- else -}}
>> 14: apiVersion: extensions/v1beta1
   15: {{- end }}
   16: kind: Ingress
   17: metadata:
```
