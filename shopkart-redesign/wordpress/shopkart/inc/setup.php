<?php
/**
 * Theme setup, assets and WooCommerce hooks.
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action(
	'after_setup_theme',
	function () {
		add_theme_support( 'title-tag' );
		add_theme_support( 'post-thumbnails' );
		add_theme_support( 'automatic-feed-links' );
		add_theme_support( 'html5', array( 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script' ) );
		add_theme_support(
			'custom-logo',
			array(
				'height'      => 64,
				'width'       => 220,
				'flex-width'  => true,
				'flex-height' => true,
			)
		);
		add_theme_support( 'woocommerce' );
		register_nav_menus(
			array(
				'footer' => __( 'Footer links (optional)', 'shopkart' ),
			)
		);
	}
);

/* Assets */
add_action(
	'wp_enqueue_scripts',
	function () {
		$css = get_theme_file_path( 'assets/css/main.css' );
		$js  = get_theme_file_path( 'assets/js/main.js' );
		wp_enqueue_style( 'shopkart', get_theme_file_uri( 'assets/css/main.css' ), array(), file_exists( $css ) ? filemtime( $css ) : SK_VERSION );
		wp_enqueue_script( 'shopkart', get_theme_file_uri( 'assets/js/main.js' ), array( 'jquery' ), file_exists( $js ) ? filemtime( $js ) : SK_VERSION, true );

		$wishlist = get_page_by_path( 'wishlist' );
		wp_localize_script(
			'shopkart',
			'SKW',
			array(
				'ajaxUrl'     => admin_url( 'admin-ajax.php' ),
				'wcAjax'      => add_query_arg( 'wc-ajax', '%%endpoint%%', home_url( '/' ) ),
				'storeApi'    => esc_url_raw( rest_url( 'wc/store/v1/' ) ),
				'home'        => home_url( '/' ),
				'shop'        => function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : home_url( '/' ),
				'cart'        => function_exists( 'wc_get_cart_url' ) ? wc_get_cart_url() : home_url( '/' ),
				'checkout'    => function_exists( 'wc_get_checkout_url' ) ? wc_get_checkout_url() : home_url( '/' ),
				'wishlist'    => $wishlist ? get_permalink( $wishlist ) : '',
				'productImgs' => get_theme_file_uri( 'assets/products/' ),
				'manifest'    => sk_manifest(),
				'currency'    => 'INR',
			)
		);
	}
);

/* WooCommerce: our own layout and styles replace the legacy ones. */
add_filter(
	'woocommerce_enqueue_styles',
	function ( $styles ) {
		unset( $styles['woocommerce-layout'], $styles['woocommerce-smallscreen'], $styles['woocommerce-general'] );
		return $styles;
	}
);
add_filter(
	'loop_shop_per_page',
	function () {
		return 24;
	},
	20
);
add_filter( 'woocommerce_show_page_title', '__return_false' );

/* Add to cart buttons on listings: icon and short label, same ajax behaviour as WooCommerce. */
add_filter(
	'woocommerce_loop_add_to_cart_args',
	function ( $args, $product ) {
		$args['class'] = trim( 'pc-add ' . ( isset( $args['class'] ) ? $args['class'] : '' ) );
		return $args;
	},
	10,
	2
);
add_filter(
	'woocommerce_loop_add_to_cart_link',
	function ( $html, $product ) {
		$label = $product->is_purchasable() && $product->is_in_stock() && $product->is_type( 'simple' ) ? __( 'Add', 'shopkart' ) : __( 'View', 'shopkart' );
		return preg_replace( '#>(.*?)</a>#s', '>' . sk_icon( 'plus' ) . '<span>' . esc_html( $label ) . '</span></a>', $html, 1 );
	},
	10,
	2
);

/* Cart count and drawer contents refresh through WooCommerce cart fragments. */
add_filter(
	'woocommerce_add_to_cart_fragments',
	function ( $fragments ) {
		$count                                  = WC()->cart ? WC()->cart->get_cart_contents_count() : 0;
		$fragments['span.sk-cart-count']        = '<span class="count sk-cart-count" data-n="' . (int) $count . '" aria-hidden="true">' . ( $count ? (int) $count : '' ) . '</span>';
		ob_start();
		echo '<div class="widget_shopping_cart_content">';
		woocommerce_mini_cart();
		echo '</div>';
		$fragments['div.widget_shopping_cart_content'] = ob_get_clean();
		return $fragments;
	}
);

/* Body classes used by the stylesheet. */
add_filter(
	'body_class',
	function ( $classes ) {
		if ( function_exists( 'is_woocommerce' ) && ( is_cart() || is_checkout() || is_account_page() ) ) {
			$classes[] = 'sk-wc-page';
		}
		return $classes;
	}
);

/* Replace the default "Read more" style excerpt ellipsis. */
add_filter(
	'excerpt_more',
	function () {
		return '&hellip;';
	}
);

/* Remove emoji scripts: small speed win, no visual change. */
remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
remove_action( 'wp_print_styles', 'print_emoji_styles' );

/** Fallback icons when no Site Icon has been set in the Customizer. */
add_action(
	'wp_head',
	function () {
		if ( has_site_icon() ) {
			return;
		}
		echo '<link rel="icon" type="image/png" sizes="32x32" href="' . esc_url( get_theme_file_uri( 'assets/img/favicon-32.png' ) ) . '">' . "\n";
		echo '<link rel="apple-touch-icon" href="' . esc_url( get_theme_file_uri( 'assets/img/apple-touch-icon.png' ) ) . '">' . "\n";
	},
	5
);

/**
 * Cache plugins that delay scripts until the first tap would make the first
 * click on the cart, search or wishlist do nothing. Keep our scripts exempt.
 */
add_filter(
	'wp_script_attributes',
	function ( $attr ) {
		if ( isset( $attr['id'] ) && preg_match( '/^(shopkart|jquery-core|jquery-migrate)/', $attr['id'] ) ) {
			$attr['data-no-optimize'] = '1';
			$attr['data-no-defer']    = '1';
			$attr['data-cfasync']     = 'false';
		}
		return $attr;
	}
);
add_filter(
	'wp_inline_script_attributes',
	function ( $attr ) {
		if ( isset( $attr['id'] ) && preg_match( '/^(shopkart|jquery-core|jquery-migrate)/', $attr['id'] ) ) {
			$attr['data-no-optimize'] = '1';
			$attr['data-no-defer']    = '1';
			$attr['data-cfasync']     = 'false';
		}
		return $attr;
	}
);
