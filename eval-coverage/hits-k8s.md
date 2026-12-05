# Coverage eval — k8s

Repos: mpromonet/webrtc-streamer (via `"apiVersion: extensions/v1beta1" "kind: Ingress" language:YAML`), motiv-labs/janus (via `"apiVersion: policy/v1beta1" language:YAML`), boz/kail (via `"apiVersion: extensions/v1beta1" "kind: Ingress" language:YAML`), jpetazzo/container.training (via `"apiVersion: policy/v1beta1" language:YAML`), luksa/kubernetes-in-action (via `"apiVersion: batch/v1beta1" language:YAML`)

New hits in this family: 50 (showing seeded random sample of 15, seed=42)

- `luksa/kubernetes-in-action:Chapter09/kubia-deployment-v2.yaml:1` — apps/v1beta1 Deployment [eol]
  apps/v1beta1 Deployment is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
>> 1: apiVersion: apps/v1beta1
   2: kind: Deployment
   3: metadata:
   4:   name: kubia
```

- `luksa/kubernetes-in-action:Chapter17/replicaset-crashingpods.yaml:1` — extensions/v1beta1 ReplicaSet [eol]
  extensions/v1beta1 ReplicaSet is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
>> 1: apiVersion: extensions/v1beta1
   2: kind: ReplicaSet
   3: metadata:
   4:   name: crashing-pods
```

- `luksa/kubernetes-in-action:Chapter16/frontend-podaffinity-rack.yaml:1` — extensions/v1beta1 Deployment [eol]
  extensions/v1beta1 Deployment is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
>> 1: apiVersion: extensions/v1beta1
   2: kind: Deployment
   3: metadata:
   4:   name: frontend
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

- `luksa/kubernetes-in-action:Chapter10/kubia-statefulset-peers.yaml:1` — apps/v1beta1 StatefulSet [eol]
  apps/v1beta1 StatefulSet is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
>> 1: apiVersion: apps/v1beta1
   2: kind: StatefulSet
   3: metadata:
   4:   name: kubia
```

- `luksa/kubernetes-in-action:Chapter05/kubia-ingress.yaml:1` — extensions/v1beta1 Ingress [eol]
  extensions/v1beta1 Ingress is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use networking.k8s.io/v1.

```
>> 1: apiVersion: extensions/v1beta1
   2: kind: Ingress
   3: metadata:
   4:   name: kubia
```

- `luksa/kubernetes-in-action:Chapter15/deployment-apps-v1beta2.yaml:1` — apps/v1beta2 Deployment [eol]
  apps/v1beta2 Deployment is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
>> 1: apiVersion: apps/v1beta2
   2: kind: Deployment
   3: metadata:
   4:   name: kubia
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

- `motiv-labs/janus:janus/templates/pdb.yaml:1` — policy/v1beta1 PodDisruptionBudget [eol]
  policy/v1beta1 PodDisruptionBudget is not served since Kubernetes v1.25 (released 2022-08-23); applying it fails on any cluster at v1.25 or later. Use policy/v1.

```
>> 1: apiVersion: policy/v1beta1
   2: kind: PodDisruptionBudget
   3: metadata:
   4:   name: {{ include "janus.fullname" . }}
```

- `luksa/kubernetes-in-action:Chapter18/website-controller.yaml:1` — apps/v1beta1 Deployment [eol]
  apps/v1beta1 Deployment is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
>> 1: apiVersion: apps/v1beta1
   2: kind: Deployment
   3: metadata:
   4:   name: website-controller
```

- `luksa/kubernetes-in-action:Chapter18/website-crd.yaml:1` — apiextensions.k8s.io/v1beta1 CustomResourceDefinition [eol]
  apiextensions.k8s.io/v1beta1 CustomResourceDefinition is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use apiextensions.k8s.io/v1.

```
>> 1: apiVersion: apiextensions.k8s.io/v1beta1
   2: kind: CustomResourceDefinition
   3: metadata:
   4:   name: websites.extensions.example.com
```

- `jpetazzo/container.training:k8s/portworx.yaml:922` — apiextensions.k8s.io/v1beta1 CustomResourceDefinition [eol]
  apiextensions.k8s.io/v1beta1 CustomResourceDefinition is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use apiextensions.k8s.io/v1.

```
   919:   storedVersions: []
   920: 
   921: ---
>> 922: apiVersion: apiextensions.k8s.io/v1beta1
   923: kind: CustomResourceDefinition
   924: metadata:
   925:   annotations:
```

- `luksa/kubernetes-in-action:Chapter05/kubia-ingress-tls.yaml:1` — extensions/v1beta1 Ingress [eol]
  extensions/v1beta1 Ingress is not served since Kubernetes v1.22 (released 2021-08-04); applying it fails on any cluster at v1.22 or later. Use networking.k8s.io/v1.

```
>> 1: apiVersion: extensions/v1beta1
   2: kind: Ingress
   3: metadata:
   4:   name: kubia
```

- `luksa/kubernetes-in-action:Chapter04/kubia-replicaset-matchexpressions.yaml:1` — apps/v1beta2 ReplicaSet [eol]
  apps/v1beta2 ReplicaSet is not served since Kubernetes v1.16 (released 2019-09-18); applying it fails on any cluster at v1.16 or later. Use apps/v1.

```
>> 1: apiVersion: apps/v1beta2
   2: kind: ReplicaSet
   3: metadata:
   4:   name: kubia
```
