# WallImagesApi

All URIs are relative to *http://localhost:8080*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**deleteWallImage**](WallImagesApi.md#deletewallimage) | **DELETE** /api/wall-images/{wallImageId} | Delete a wall image |
| [**getWallImageById**](WallImagesApi.md#getwallimagebyid) | **GET** /api/wall-images/{wallImageId} | Get wall image metadata |
| [**getWallImageData**](WallImagesApi.md#getwallimagedata) | **GET** /api/wall-images/{wallImageId}/data | Download the wall image display copy (compressed, max 1920 px long side) |
| [**getWallImageOriginal**](WallImagesApi.md#getwallimageoriginal) | **GET** /api/wall-images/{wallImageId}/original | Download the wall image at full resolution |
| [**getWallImageThumbnail**](WallImagesApi.md#getwallimagethumbnail) | **GET** /api/wall-images/{wallImageId}/thumbnail | Download wall image thumbnail |
| [**listWallImages**](WallImagesApi.md#listwallimages) | **GET** /api/gyms/{gymId}/wall-images | List wall images for a gym |
| [**updateWallImage**](WallImagesApi.md#updatewallimage) | **PUT** /api/wall-images/{wallImageId} | Update a wall image (name and, optionally, the photo) |
| [**uploadWallImage**](WallImagesApi.md#uploadwallimage) | **POST** /api/gyms/{gymId}/wall-images | Upload a wall image (admin or gym staff) |



## deleteWallImage

> deleteWallImage(wallImageId, gymId)

Delete a wall image

### Example

```ts
import {
  Configuration,
  WallImagesApi,
} from '';
import type { DeleteWallImageRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new WallImagesApi(config);

  const body = {
    // number
    wallImageId: 56,
    // number
    gymId: 56,
  } satisfies DeleteWallImageRequest;

  try {
    const data = await api.deleteWallImage(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **wallImageId** | `number` |  | [Defaults to `undefined`] |
| **gymId** | `number` |  | [Defaults to `undefined`] |

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: Not defined


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Wall image deleted |  -  |
| **403** | Forbidden |  -  |
| **404** | Wall image not found |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getWallImageById

> WallImageDetail getWallImageById(wallImageId)

Get wall image metadata

### Example

```ts
import {
  Configuration,
  WallImagesApi,
} from '';
import type { GetWallImageByIdRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new WallImagesApi(config);

  const body = {
    // number
    wallImageId: 56,
  } satisfies GetWallImageByIdRequest;

  try {
    const data = await api.getWallImageById(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **wallImageId** | `number` |  | [Defaults to `undefined`] |

### Return type

[**WallImageDetail**](WallImageDetail.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Wall image metadata |  -  |
| **404** | Wall image not found |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getWallImageData

> Blob getWallImageData(wallImageId, v, ifNoneMatch)

Download the wall image display copy (compressed, max 1920 px long side)

### Example

```ts
import {
  Configuration,
  WallImagesApi,
} from '';
import type { GetWallImageDataRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new WallImagesApi(config);

  const body = {
    // number
    wallImageId: 56,
    // number | Image version (the wall\'s uploadedDate as epoch seconds). When it matches the current version the response is cached as immutable; otherwise it is revalidated with the ETag (optional)
    v: 789,
    // string | ETag from a previous response. Returns 304 without the body when it still matches (optional)
    ifNoneMatch: ifNoneMatch_example,
  } satisfies GetWallImageDataRequest;

  try {
    const data = await api.getWallImageData(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **wallImageId** | `number` |  | [Defaults to `undefined`] |
| **v** | `number` | Image version (the wall\&#39;s uploadedDate as epoch seconds). When it matches the current version the response is cached as immutable; otherwise it is revalidated with the ETag | [Optional] [Defaults to `undefined`] |
| **ifNoneMatch** | `string` | ETag from a previous response. Returns 304 without the body when it still matches | [Optional] [Defaults to `undefined`] |

### Return type

**Blob**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `image/jpeg`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Wall image binary data |  -  |
| **304** | Not modified (If-None-Match matched the current ETag) |  -  |
| **404** | Wall image not found |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getWallImageOriginal

> Blob getWallImageOriginal(wallImageId, v, ifNoneMatch)

Download the wall image at full resolution

Only walls uploaded with fullResolution have an original (see hasOriginal)

### Example

```ts
import {
  Configuration,
  WallImagesApi,
} from '';
import type { GetWallImageOriginalRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new WallImagesApi(config);

  const body = {
    // number
    wallImageId: 56,
    // number | Image version (the wall\'s uploadedDate as epoch seconds). When it matches the current version the response is cached as immutable; otherwise it is revalidated with the ETag (optional)
    v: 789,
    // string | ETag from a previous response. Returns 304 without the body when it still matches (optional)
    ifNoneMatch: ifNoneMatch_example,
  } satisfies GetWallImageOriginalRequest;

  try {
    const data = await api.getWallImageOriginal(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **wallImageId** | `number` |  | [Defaults to `undefined`] |
| **v** | `number` | Image version (the wall\&#39;s uploadedDate as epoch seconds). When it matches the current version the response is cached as immutable; otherwise it is revalidated with the ETag | [Optional] [Defaults to `undefined`] |
| **ifNoneMatch** | `string` | ETag from a previous response. Returns 304 without the body when it still matches | [Optional] [Defaults to `undefined`] |

### Return type

**Blob**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `image/jpeg`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Full-resolution wall image (re-encoded JPEG, no EXIF) |  -  |
| **304** | Not modified (If-None-Match matched the current ETag) |  -  |
| **404** | Wall image not found, or it has no full-resolution original |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getWallImageThumbnail

> Blob getWallImageThumbnail(wallImageId, v, ifNoneMatch)

Download wall image thumbnail

### Example

```ts
import {
  Configuration,
  WallImagesApi,
} from '';
import type { GetWallImageThumbnailRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new WallImagesApi(config);

  const body = {
    // number
    wallImageId: 56,
    // number | Image version (the wall\'s uploadedDate as epoch seconds). When it matches the current version the response is cached as immutable; otherwise it is revalidated with the ETag (optional)
    v: 789,
    // string | ETag from a previous response. Returns 304 without the body when it still matches (optional)
    ifNoneMatch: ifNoneMatch_example,
  } satisfies GetWallImageThumbnailRequest;

  try {
    const data = await api.getWallImageThumbnail(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **wallImageId** | `number` |  | [Defaults to `undefined`] |
| **v** | `number` | Image version (the wall\&#39;s uploadedDate as epoch seconds). When it matches the current version the response is cached as immutable; otherwise it is revalidated with the ETag | [Optional] [Defaults to `undefined`] |
| **ifNoneMatch** | `string` | ETag from a previous response. Returns 304 without the body when it still matches | [Optional] [Defaults to `undefined`] |

### Return type

**Blob**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `image/jpeg`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Thumbnail binary data |  -  |
| **304** | Not modified (If-None-Match matched the current ETag) |  -  |
| **404** | Wall image not found |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listWallImages

> WallImagePageResponse listWallImages(gymId, page, size)

List wall images for a gym

### Example

```ts
import {
  Configuration,
  WallImagesApi,
} from '';
import type { ListWallImagesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new WallImagesApi(config);

  const body = {
    // number
    gymId: 56,
    // number (optional)
    page: 56,
    // number (optional)
    size: 56,
  } satisfies ListWallImagesRequest;

  try {
    const data = await api.listWallImages(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **gymId** | `number` |  | [Defaults to `undefined`] |
| **page** | `number` |  | [Optional] [Defaults to `0`] |
| **size** | `number` |  | [Optional] [Defaults to `20`] |

### Return type

[**WallImagePageResponse**](WallImagePageResponse.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Paginated list of wall image summaries |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateWallImage

> updateWallImage(wallImageId, gymId, wallName, image, fullResolution)

Update a wall image (name and, optionally, the photo)

### Example

```ts
import {
  Configuration,
  WallImagesApi,
} from '';
import type { UpdateWallImageRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new WallImagesApi(config);

  const body = {
    // number
    wallImageId: 56,
    // number | Gym the wall belongs to
    gymId: 56,
    // string | Name of the physical wall
    wallName: wallName_example,
    // Blob | New wall photo (JPEG or PNG, max 25 MB, max 50 MP). Omit to keep the current one (optional)
    image: BINARY_DATA_HERE,
    // boolean | Store the photo at full resolution. Only applies when a new image is sent (optional)
    fullResolution: true,
  } satisfies UpdateWallImageRequest;

  try {
    const data = await api.updateWallImage(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **wallImageId** | `number` |  | [Defaults to `undefined`] |
| **gymId** | `number` | Gym the wall belongs to | [Defaults to `undefined`] |
| **wallName** | `string` | Name of the physical wall | [Defaults to `undefined`] |
| **image** | `Blob` | New wall photo (JPEG or PNG, max 25 MB, max 50 MP). Omit to keep the current one | [Optional] [Defaults to `undefined`] |
| **fullResolution** | `boolean` | Store the photo at full resolution. Only applies when a new image is sent | [Optional] [Defaults to `false`] |

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `multipart/form-data`
- **Accept**: Not defined


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Wall image updated |  -  |
| **400** | Invalid file |  -  |
| **403** | Forbidden |  -  |
| **404** | Wall image not found |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## uploadWallImage

> uploadWallImage(gymId, image, wallName, fullResolution)

Upload a wall image (admin or gym staff)

### Example

```ts
import {
  Configuration,
  WallImagesApi,
} from '';
import type { UploadWallImageRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new WallImagesApi(config);

  const body = {
    // number
    gymId: 56,
    // Blob | Wall photo file (JPEG or PNG, max 25 MB, max 50 MP)
    image: BINARY_DATA_HERE,
    // string | Name of the physical wall (e.g. \\\"Cave\\\", \\\"Slab Left\\\")
    wallName: wallName_example,
    // boolean | Store the photo at full resolution. Only applies when a new image is sent (optional)
    fullResolution: true,
  } satisfies UploadWallImageRequest;

  try {
    const data = await api.uploadWallImage(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **gymId** | `number` |  | [Defaults to `undefined`] |
| **image** | `Blob` | Wall photo file (JPEG or PNG, max 25 MB, max 50 MP) | [Defaults to `undefined`] |
| **wallName** | `string` | Name of the physical wall (e.g. \\\&quot;Cave\\\&quot;, \\\&quot;Slab Left\\\&quot;) | [Defaults to `undefined`] |
| **fullResolution** | `boolean` | Store the photo at full resolution. Only applies when a new image is sent | [Optional] [Defaults to `false`] |

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `multipart/form-data`
- **Accept**: Not defined


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **201** | Image uploaded successfully |  -  |
| **400** | Invalid file |  -  |
| **403** | Forbidden |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)

