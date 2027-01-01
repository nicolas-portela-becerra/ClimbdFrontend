# UsersApi

All URIs are relative to *http://localhost:8080*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**activateUsers**](UsersApi.md#activateusers) | **POST** /api/users/activate-users | Activate users by their IDs |
| [**deleteCurrentUser**](UsersApi.md#deletecurrentuser) | **DELETE** /api/users/me | Delete the logged-in user\&#39;s account |
| [**forgotPassword**](UsersApi.md#forgotpassword) | **POST** /api/users/forgot-password | Request a password reset email |
| [**getCurrentUser**](UsersApi.md#getcurrentuser) | **GET** /api/users/me | Get the logged-in user with their per-gym roles |
| [**getDeactivated**](UsersApi.md#getdeactivated) | **GET** /api/users/deactivated | Get all deactivated users |
| [**resetPassword**](UsersApi.md#resetpasswordoperation) | **POST** /api/users/reset-password | Set a new password with the emailed token |
| [**setDefaultGym**](UsersApi.md#setdefaultgym) | **PUT** /api/users/me/default-gym | Set or remove the logged-in user\&#39;s default gym |



## activateUsers

> ActivateUsers200Response activateUsers(requestBody)

Activate users by their IDs

### Example

```ts
import {
  Configuration,
  UsersApi,
} from '';
import type { ActivateUsersRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UsersApi(config);

  const body = {
    // Array<number>
    requestBody: ...,
  } satisfies ActivateUsersRequest;

  try {
    const data = await api.activateUsers(body);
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
| **requestBody** | `Array<number>` |  | |

### Return type

[**ActivateUsers200Response**](ActivateUsers200Response.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Users activated successfully |  -  |
| **400** | Invalid input |  -  |
| **401** | Missing or invalid access token |  -  |
| **403** | Forbidden - admin only |  -  |
| **500** | Internal server error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteCurrentUser

> deleteCurrentUser()

Delete the logged-in user\&#39;s account

Permanent. Deletes the user, their logbook, competition registrations and results, and gym roles, and logs them out of every device. The boulders they created stay, under the \&quot;Deleted user\&quot; placeholder, and the stored rankings of finished competitions are kept.

### Example

```ts
import {
  Configuration,
  UsersApi,
} from '';
import type { DeleteCurrentUserRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UsersApi(config);

  try {
    const data = await api.deleteCurrentUser();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Account deleted |  -  |
| **401** | Missing or invalid access token |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## forgotPassword

> forgotPassword(emailRequest)

Request a password reset email

Public. Always returns 202 for a well-formed email, whether or not an account exists, so it can\&#39;t be used to find out which emails are registered.

### Example

```ts
import {
  Configuration,
  UsersApi,
} from '';
import type { ForgotPasswordRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new UsersApi();

  const body = {
    // EmailRequest
    emailRequest: ...,
  } satisfies ForgotPasswordRequest;

  try {
    const data = await api.forgotPassword(body);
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
| **emailRequest** | [EmailRequest](EmailRequest.md) |  | |

### Return type

`void` (Empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **202** | Request accepted |  -  |
| **400** | Invalid input |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getCurrentUser

> CurrentUserResponse getCurrentUser()

Get the logged-in user with their per-gym roles

Use it on app start and after a role change to decide which controls to show.

### Example

```ts
import {
  Configuration,
  UsersApi,
} from '';
import type { GetCurrentUserRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UsersApi(config);

  try {
    const data = await api.getCurrentUser();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**CurrentUserResponse**](CurrentUserResponse.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Current user |  -  |
| **401** | Missing or invalid access token |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDeactivated

> DeactivatedUsersResponse getDeactivated()

Get all deactivated users

### Example

```ts
import {
  Configuration,
  UsersApi,
} from '';
import type { GetDeactivatedRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UsersApi(config);

  try {
    const data = await api.getDeactivated();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**DeactivatedUsersResponse**](DeactivatedUsersResponse.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | List of deactivated users |  -  |
| **400** | Invalid request |  -  |
| **401** | Missing or invalid access token |  -  |
| **403** | Forbidden - admin only |  -  |
| **500** | Internal server error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## resetPassword

> resetPassword(resetPasswordRequest)

Set a new password with the emailed token

Public. The token is single use and lasts 30 minutes. Also activates the account and logs the user out of every device.

### Example

```ts
import {
  Configuration,
  UsersApi,
} from '';
import type { ResetPasswordOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new UsersApi();

  const body = {
    // ResetPasswordRequest
    resetPasswordRequest: ...,
  } satisfies ResetPasswordOperationRequest;

  try {
    const data = await api.resetPassword(body);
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
| **resetPasswordRequest** | [ResetPasswordRequest](ResetPasswordRequest.md) |  | |

### Return type

`void` (Empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Password changed |  -  |
| **400** | Invalid password, or an invalid, expired or already used token |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setDefaultGym

> setDefaultGym(defaultGymRequest)

Set or remove the logged-in user\&#39;s default gym

The app opens on the walls of this gym. It is returned in user.defaultGymId.

### Example

```ts
import {
  Configuration,
  UsersApi,
} from '';
import type { SetDefaultGymRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UsersApi(config);

  const body = {
    // DefaultGymRequest
    defaultGymRequest: ...,
  } satisfies SetDefaultGymRequest;

  try {
    const data = await api.setDefaultGym(body);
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
| **defaultGymRequest** | [DefaultGymRequest](DefaultGymRequest.md) |  | |

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: Not defined


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Default gym saved |  -  |
| **401** | Missing or invalid access token |  -  |
| **404** | Gym not found |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)

