export const MAIN_PLUGIN_FILE = `<?php
/**
 * Plugin Name: {{PLUGIN_TITLE}}
 * Plugin URI: {{AUTHOR_URI}}
 * Description: {{PLUGIN_DESCRIPTION}}
 * Version: {{PLUGIN_VERSION}}
 * Author: {{AUTHOR_NAME}}
 * Author URI: {{AUTHOR_URI}}
 * License: GPLv2 or later
 */
namespace Tangible\\{{PROJECT_NAMESPACE}};

use tangible\\framework;
use tangible\\updater;

define( '{{PROJECT_CONST}}_VERSION', '{{PLUGIN_VERSION}}' );

require __DIR__ . '/vendor/autoload.php';
require __DIR__ . '/vendor/tangible/framework/index.php';
require __DIR__ . '/vendor/tangible/updater/index.php';

class Plugin {
  public static $plugin;
  public $settings;

  public function __construct() {
    add_action( 'plugins_loaded', [ $this, 'init_framework' ] );
    add_action( 'plugins_loaded', [ $this, 'init_updater' ], 11 );
    add_action( 'init', [ $this, 'load_includes' ] );
  }

  public function init_framework() {
    if ( defined( 'WP_SANDBOX_SCRAPING' ) ) return;

    self::$plugin = framework\\register_plugin([
      'name' => '{{PLUGIN_SLUG}}',
      'title' => '{{PLUGIN_TITLE}}',
      'setting_prefix' => '{{PLUGIN_SLUG}}',
      'version' => {{PROJECT_CONST}}_VERSION,
      'file_path' => __FILE__,
      'base_path' => plugin_basename( __FILE__ ),
      'dir_path' => plugin_dir_path( __FILE__ ),
      'url' => plugins_url( '/', __FILE__ ),
      'assets_url' => plugins_url( '/assets', __FILE__ ),
    ]);
  }

  public function init_updater() {
    updater\\register_plugin([
      'name' => self::$plugin->name ?? '{{PLUGIN_SLUG}}',
      'file' => __FILE__,
    ]);
  }

  public function load_includes() {
    include_once __DIR__ . '/includes/Admin/Settings.php';
    $this->settings = new \\Tangible\\{{PROJECT_NAMESPACE}}\\Admin\\Settings(self::$plugin);
  }
}

// Instantiate the plugin
new Plugin();
`;

export const SETTINGS_PHP = `<?php declare(strict_types=1);

namespace Tangible\\{{PROJECT_NAMESPACE}}\\Admin;

defined('ABSPATH') or die();

use Tangible\\{{PROJECT_NAMESPACE}}\\Plugin;
// {{MODULE_USES}}

class Settings {
    // {{MODULE_PROPERTIES}}

    public function __construct() {
        // {{MODULE_INSTANTIATIONS}}

        $this->register_settings();
    }

    /**
     * @see https://docs.tangible.one/modules/plugin-framework/plugin-settings/
     */
    public function register_settings() : void {
        \\tangible\\framework\\register_plugin_settings(
            Plugin::$plugin, 
            [
                'title_callback' => function() {
                    ?>
                    <img class="plugin-logo"
                        src="<?= Plugin::$plugin->assets_url ?>/images/tangible-logo.png"
                        alt="Logo"
                        width="40"
                    >
                    <?= Plugin::$plugin->title ?>
                    <?php
                },
                'css'  => Plugin::$plugin->assets_url . '/build/admin.min.css',
                'js'   => Plugin::$plugin->assets_url . '/build/admin.min.js',
                'tabs' => [
                    'welcome' => [
                        'title' => 'Welcome',
                        'callback' => function() {
                          ?>
                            Hello, world.
         
                            <ul>
                              <li>Plugin: <?php echo Plugin::$plugin->title; ?></li>
                              <li>Version: <?php echo Plugin::$plugin->version; ?></li>
                              <li>Assets URL: <?php echo Plugin::$plugin->assets_url; ?></li>                  
                            </ul>
         
                          <?php
                        }
                    ],
                    // {{MODULE_TABS}}
                ]
            ] 
        );
    }

    public function get_current_page_key( string $context ) {
        $items = get_option( '{{PLUGIN_SLUG}}_' . $context, false );
        if( ! $items || count($items) === 0 ) return false;
        return array_keys($items)[0];
    }

    public function display_notice( array $notice ) : void {
        ?><div class="notice notice-<?= esc_attr( $notice['status'] ) ?> is-dismissible">
            <p>
                <strong><?= esc_html( $notice['title'] ) ?></strong><br />
                <?= wp_kses_post( $notice['content'] ?? '' ) ?>
            </p>
        </div><?php
    }
}
`;

export const TANGIBLE_CONFIG = `module.exports = {
  build: [
    // {{MODULE_BUILD_CONFIGS}}
  ],
  format: 'assets/src/**/*.{php,ts,tsx,scss}',
};
`;

export const ENQUEUE_SCRIPT_PHP = `<?php
namespace Tangible\\{{PROJECT_NAMESPACE}}\\Admin;

function enqueue_assets() {
  wp_enqueue_script(
    '{{PLUGIN_SLUG}}-app',
    plugins_url( '/assets/build/app.min.js', __FILE__ ),
    [ 'wp-element', 'wp-components', 'wp-i18n' ],
    {{PROJECT_CONST}}_VERSION,
    true
  );

  wp_enqueue_style(
    '{{PLUGIN_SLUG}}-app',
    plugins_url( '/assets/build/app.min.css', __FILE__ ),
    [ 'wp-components' ],
    {{PROJECT_CONST}}_VERSION
  );
}

add_action( 'admin_enqueue_scripts', __NAMESPACE__ . '\\\\enqueue_assets' );
`;

export const MODULE_ADMIN_CLASS = `<?php

namespace Tangible\\{{PROJECT_NAMESPACE}}\\Admin\\Tabs;

defined('ABSPATH') or die();

use Tangible\\{{PROJECT_NAMESPACE}}\\Plugin;

class {{Module}}Tab {

    public function enqueue_scripts() {
        wp_enqueue_style(
            '{{PLUGIN_SLUG}}-{{module}}',
            Plugin::$plugin->assets_url . '/build/{{module}}.min.css',
            [],
            Plugin::$plugin->version
        );
        
        wp_enqueue_script(
            '{{PLUGIN_SLUG}}-{{module}}',
            Plugin::$plugin->assets_url . '/build/{{module}}.min.js',
            [ 'wp-element', 'wp-i18n', 'wp-api-fetch' ],
            Plugin::$plugin->version,
            true
        );

        wp_localize_script(
            '{{PLUGIN_SLUG}}-{{module}}',
            '{{projectCamelSlug}}Data',
            array(
                'apiUrl'    => '{{PLUGIN_SLUG}}/v1', 
                'nonce'     => wp_create_nonce( 'wp_rest' ),
                'apiKey'    => get_option( '{{PLUGIN_SLUG}}_api_key' ),
                'siteUrl'   => get_site_url(),
            )
        );
    }

    public function render() : void {
        $this->enqueue_scripts();
        ?>
        <div id="{{PLUGIN_SLUG}}-{{module}}-root">
            <div class="{{PLUGIN_SLUG}}-{{module}}-loading">Loading {{module}}..</div>
        </div>
        <?php
    }
	
}
`;

export const ABSTRACT_ENDPOINT_PHP = `<?php

namespace Tangible\\{{PROJECT_NAMESPACE}}\\API\\Endpoints;

use WP_REST_Request;
use WP_Error;

abstract class AbstractEndpoint {

    /**
     * REST namespace.
     */
    protected string $namespace = '{{PLUGIN_SLUG}}/v1';

    /**
     * Each endpoint MUST register its routes.
     */
    abstract public function register_routes(): void;

    /**
     * Final authorization entry point.
     *
     * @param WP_REST_Request $request
     * @return true|WP_Error
     */
    final public function authorize( WP_REST_Request $request ) {

        // 1. API key auth (global)
        $result = $this->authorize_api_key( $request );
        if ( $result !== true ) {
            return $result;
        }

        // 2. Endpoint-specific auth (optional)
        return $this->additional_authorization( $request );
    }

    /**
     * API key validation (shared logic).
     */
    protected function authorize_api_key( WP_REST_Request $request ) {

        $auth_header = $request->get_header( 'authorization' );

        if ( empty( $auth_header ) ) {
            return new WP_Error(
                'missing_auth_header',
                'Authorization header is required',
                [ 'status' => 401 ]
            );
        }

        if ( ! preg_match( '/^Bearer\\s+([A-Za-z0-9+\\/=_-]+)$/i', $auth_header, $matches ) ) {
            return new WP_Error(
                'invalid_auth_format',
                'Invalid authorization header format',
                [ 'status' => 401 ]
            );
        }

        $provided_key = trim( $matches[1] );
        $stored_key = get_option( '{{PLUGIN_SLUG}}_api_key', '' );

        if ( empty( $stored_key ) ) {
            return new WP_Error(
                'api_key_not_configured',
                'API key not configured on site',
                [ 'status' => 500 ]
            );
        }

        if ( ! hash_equals( $stored_key, $provided_key ) ) {
            return new WP_Error(
                'invalid_api_key',
                'Invalid API key',
                [ 'status' => 403 ]
            );
        }

        return true;
    }

    /**
     * Optional per-endpoint authorization hook.
     */
    protected function additional_authorization( WP_REST_Request $request ) {
        return true;
    }

    /**
     * Standard success response helper.
     */
    protected function success( $data = [], int $status = 200 ) {
        return rest_ensure_response( [
            'success' => true,
            'data'    => $data,
        ] )->set_status( $status );
    }

    /**
     * Standard error response helper.
     */
    protected function error( string $message, int $status = 400 ) {
        return new WP_Error(
            'endpoint_error',
            $message,
            [ 'status' => $status ]
        );
    }
}
`;

export const SETTINGS_ENDPOINT_PHP = `<?php

namespace Tangible\\{{PROJECT_NAMESPACE}}\\API\\Endpoints;

use WP_REST_Request;

class SettingsEndpoint extends AbstractEndpoint {

    public function register_routes(): void {
        register_rest_route( $this->namespace, '/settings', [
            [
                'methods'             => 'GET',
                'callback'            => [ $this, 'get_settings' ],
                'permission_callback' => [ $this, 'authorize' ],
            ],
            [
                'methods'             => 'POST',
                'callback'            => [ $this, 'update_settings' ],
                'permission_callback' => [ $this, 'authorize' ],
            ]
        ] );
    }

    public function get_settings( WP_REST_Request $request ) {
        return $this->success( [
            'site_url' => get_site_url(),
            'version'  => '{{PLUGIN_VERSION}}',
        ] );
    }

    public function update_settings( WP_REST_Request $request ) {
        return $this->success( [ 'message' => 'Settings updated' ] );
    }
}
`;

export const MODULE_ENDPOINT_PHP = `<?php
/**
 * {{Module}} REST API endpoints.
 *
 * @package Tangible\\{{PROJECT_NAMESPACE}}
 */

namespace Tangible\\{{PROJECT_NAMESPACE}}\\API\\Endpoints;

use Tangible\\{{PROJECT_NAMESPACE}}\\Core\\{{Module}};
use WP_REST_Response;
use WP_Error;

class {{Module}}Endpoint extends AbstractEndpoint {

    /**
	 * Register routes.
	 */
	public function register_routes(): void {

		// Get all {{module}}.
		register_rest_route(
			$this->namespace,
			'/{{module}}',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'get_{{module}}' ),
				'permission_callback' => array( $this, 'check_permission' ),
			)
		);

        // Get single {{module}}.
		register_rest_route(
			$this->namespace,
			'/{{module}}/(?P<id>[a-zA-Z0-9_]+)',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'get_{{moduleSingular}}' ),
				'permission_callback' => array( $this, 'check_permission' ),
				'args'                => array(
					'id' => array(
						'validate_callback' => function( $param ) {
							return is_string( $param ) && ! empty( $param );
						},
					),
				),
			)
		);

        // Create {{module}}.
		register_rest_route(
			$this->namespace,
			'/{{module}}',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'create_{{module}}' ),
				'permission_callback' => array( $this, 'check_permission' ),
				'args'                => array(
					'name' => array(
						'required'          => false,
						'sanitize_callback' => 'sanitize_text_field',
					),
					'url' => array(
						'required'          => false,
						'sanitize_callback' => 'esc_url_raw',
					),
					'api_key' => array(
						'required'          => false,
						'sanitize_callback' => 'sanitize_text_field',
					),
					'type' => array(
						'default'           => 'destination',
						'sanitize_callback' => 'sanitize_text_field',
					),
					'auto_sync' => array(
						'default' => true,
					),
                    'status' => array(
						'default'           => 'active',
						'sanitize_callback' => 'sanitize_text_field',
					),
				),
			)
		);

        // Update {{module}}.
		register_rest_route(
			$this->namespace,
			'/{{module}}/(?P<id>[a-zA-Z0-9_]+)',
			array(
				'methods'             => 'PUT',
				'callback'            => array( $this, 'update_connection' ),
				'permission_callback' => array( $this, 'check_permission' ),
				'args'                => array(
					'id' => array(
						'validate_callback' => function( $param ) {
							return is_string( $param ) && ! empty( $param );
						},
					),
				),
			)
		);

        // Delete {{module}}.
		register_rest_route(
			$this->namespace,
			'/{{module}}/(?P<id>[a-zA-Z0-9_]+)',
			array(
				'methods'             => 'DELETE',
				'callback'            => array( $this, 'delete_{{module}}' ),
				'permission_callback' => array( $this, 'check_permission' ),
				'args'                => array(
					'id' => array(
						'validate_callback' => function( $param ) {
							return is_string( $param ) && ! empty( $param );
						},
					),
				),
			)
		);
	}

    /**
	 * Check permission.
	 *
	 * @param \WP_REST_Request $request Request object.
	 * @return bool|\WP_Error
	 */
	public function check_permission( $request ) {
		if ( ! current_user_can( 'manage_options' ) ) {
			return new \WP_Error(
				'rest_forbidden',
				__( 'Sorry, you are not allowed to do that.', 'sitesync' ),
				array( 'status' => rest_authorization_required_code() )
			);
		}

		return true;
	}

    /**
     * Get all {{module}}.
     *
     * @param \\WP_REST_Request $request
     * @return \\WP_REST_Response|\\WP_Error
     */
    public function get_{{module}}( $request ) {
        $items = {{Module}}::instance()->get_all();
        
        return new WP_REST_Response(
            array(
                'success' => true,
                'data'    => $items,
            ),
            200
        );
    }

    /**
     * Get single {{moduleSingular}}.
     *
     * @param \\WP_REST_Request $request
     * @return \\WP_REST_Response|\\WP_Error
     */
    public function get_{{moduleSingular}}( $request ) {
        $id = $request->get_param( 'id' );
        $item = {{Module}}::instance()->get( $id );

        if ( ! $item ) {
            return $this->error( '{{ModuleSingular}} not found', 404 );
        }

        return $this->success( $item );
    }

    /**
	 * Create {{module}}.
	 *
	 * @param \WP_REST_Request $request Request object.
	 * @return \WP_REST_Response
	 */
	public function create_{{module}}( $request ) {
		$args = array(
			'name'      => $request->get_param( 'name' ),
			'url'       => $request->get_param( 'url' ),
			'api_key'   => $request->get_param( 'api_key' ),
			'type'      => $request->get_param( 'type' ),
			'auto_sync' => $request->get_param( 'auto_sync' ),
            'status'    => $request->get_param( 'status' ),
		);

		$result = {{Module}}::instance()->create( $args );

		if ( is_wp_error( $result ) ) {
			return new \WP_REST_Response(
				array(
					'success' => false,
					'message' => $result->get_error_message(),
				),
				400
			);
		}

		\${{moduleSingular}} = {{Module}}::instance()->get( $result );

		return new \WP_REST_Response(
			array(
				'success' => true,
				'message' => __( '{{ModuleSingular}} created successfully.', '{{PROJECT_SLUG}}' ),
				'data'    => \${{moduleSingular}},
			),
			201
		);
	}

    /**
	 * Update {{moduleSingular}}.
	 *
	 * @param \WP_REST_Request $request Request object.
	 * @return \WP_REST_Response
	 */
	public function update_{{moduleSingular}}( $request ) {
		$id = $request->get_param( 'id' );

		$args = array();
		$params = array( 'name', 'url', 'api_key', 'type', 'auto_sync', 'status' );

		foreach ( $params as $param ) {
			$value = $request->get_param( $param );
			if ( $value !== null ) {
				$args[ $param ] = $value;
			}
		}

		$result = {{Module}}::instance()->update( $id, $args );

		if ( is_wp_error( $result ) ) {
			return new \WP_REST_Response(
				array(
					'success' => false,
					'message' => $result->get_error_message(),
				),
				400
			);
		}

		\${{moduleSingular}} = {{Module}}::instance()->get( $id );

		return new \WP_REST_Response(
			array(
				'success' => true,
				'message' => __( '{{ModuleSingular}} updated successfully.', '{{PROJECT_SLUG}}' ),
				'data'    => \${{moduleSingular}},
			),
			200
		);
	}

    /**
	 * Delete {{moduleSingular}}.
	 *
	 * @param \WP_REST_Request $request Request object.
	 * @return \WP_REST_Response
	 */
	public function delete_{{moduleSingular}}( $request ) {
		$id = $request->get_param( 'id' );
		$result = {{Module}}::instance()->delete( $id );

		if ( ! $result ) {
			return new \WP_REST_Response(
				array(
					'success' => false,
					'message' => __( '{{ModuleSingular}} not found.', '{{PROJECT_SLUG}}' ),
				),
				404
			);
		}

		return new \WP_REST_Response(
			array(
				'success' => true,
				'message' => __( '{{ModuleSingular}} deleted successfully.', '{{PROJECT_SLUG}}' ),
			),
			200
		);
	}
}
`;

export const REST_API_PHP = `<?php

namespace Tangible\\{{PROJECT_NAMESPACE}}\\API;

// {{ENDPOINT_IMPORTS}}

if ( ! defined( 'ABSPATH' ) ) exit;

class RestAPI {

   public function register_endpoints(): void {
        // {{ENDPOINT_REGISTRATION}}
   }
}
`;

export const CORE_CLASS_PHP = `<?php
/**
 * {{Module}} domain class.
 *
 * @package Tangible\\{{PROJECT_NAMESPACE}}
 */

namespace Tangible\\{{PROJECT_NAMESPACE}}\\Core;

use WP_Error;

/**
 * {{Module}} class - manages {{module}}.
 */
class {{Module}} {

    // {{CONSTANTS}}

	/**
	 * Singleton instance.
	 *
	 * @var {{Module}}
	 */
	private static $instance = null;

	/**
	 * Get singleton instance.
	 *
	 * @return {{Module}}
	 */
	public static function instance() {
		if ( is_null( self::$instance ) ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

    // {{METHODS}}

    // {{ADDITIONAL_HELPERS}}
}
`;

export const DATABASE_CLASS_PHP = `<?php declare( strict_types=1 );
/**
 * Database management class.
 *
 * @package Tangible\\{{PROJECT_NAMESPACE}}
 */

namespace Tangible\\{{PROJECT_NAMESPACE}}\\Core;

use Tangible\\{{PROJECT_NAMESPACE}}\\Plugin;

/**
 * Database class.
 */
class Database {

	/**
	 * Instance.
	 *
	 * @var Database
	 */
	private static $instance = null;

	/**
	 * Get instance.
	 *
	 * @return Database
	 */
	public static function instance() {
		if ( is_null( self::$instance ) ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Constructor.
	 */
	private function __construct() {
		// Constructor logic if needed.
	}

    // {{DATABASE_TABLE_GETTERS}}

    /**
	 * Create database tables.
	 */
	public function create_tables() {
		global $wpdb;

		$charset_collate = $wpdb->get_charset_collate();

		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

        // {{DATABASE_CREATE_TABLES}}

		// Update database version.
		update_option( '{{PLUGIN_SLUG}}_db_version', {{PROJECT_CONST}}_VERSION );
	}

    /**
	 * Drop database tables.
	 */
	public function drop_tables() {
		global $wpdb;

        // {{DATABASE_DROP_TABLES}}

		delete_option( '{{PLUGIN_SLUG}}_db_version' );
	}
}
`;

